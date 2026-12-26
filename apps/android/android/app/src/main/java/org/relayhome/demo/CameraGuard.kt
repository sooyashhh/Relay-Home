package org.relayhome.demo

import android.annotation.SuppressLint
import android.app.*
import android.content.*
import android.graphics.ImageFormat
import android.hardware.camera2.*
import android.media.ImageReader
import android.os.*
import org.json.JSONObject
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.TimeUnit
import kotlin.math.abs

// The region detector retains a luma reference until disarm. Person analysis
// samples the whole frame separately and never needs a preview surface.
internal class GuardDetector(private val motion:Boolean){
    private var baseline:IntArray?=null
    private var pending=""
    private var start=0L
    private var last=0L
    private var count=0
    var percent=0
    val ready get()=baseline!=null
    fun sample(a:IntArray,now:Long):String {
        val ref=baseline?:a
        var sum=0L; var squares=0L; var n=0; var outside=0
        fun inside(i:Int)=i%80 in 16..63 && i/80 in 12..47
        for(i in a.indices){
            if(inside(i)){n++;sum+=a[i];squares+=a[i]*a[i]}
            else outside+=a[i]-ref[i]
        }
        val mean=sum.toDouble()/n
        val blind=mean<12||mean>246||squares.toDouble()/n-mean*mean<13
        if(!blind && (!ready||motion))baseline=a
        val shift=(outside.toDouble()/(a.size-n)).coerceIn(-42.0,42.0)
        percent=a.indices.count { inside(it)&&abs(a[it]-ref[it]-shift)>29 }*100/n
        val signal=when{
            blind -> "obscured"
            motion && percent>=8 -> "movement"
            !motion && percent>=20 -> "changed"
            else -> ""
        }
        if(signal!=pending||now-last>1250){pending=signal;start=now;count=0}
        last=now;count++
        val duration=when(signal){"movement"->600;"obscured"->1500;else->2500}
        return if(count>=3 && now-start>=duration)signal else ""
    }
}

class CameraGuard:Service(){
    companion object {
        @Volatile var instance:CameraGuard?=null
        @Volatile var status="Off"
        @Volatile var frames=0
        @Volatile var link=""
        @Volatile var mode=""
        @Volatile var allowUntil=0L
        @Volatile var admitted=false
        @Volatile var analysis=""
        @Volatile var displayedUntil=0L
        @Volatile var analysedAt=0L
        @Volatile var profile="Away"
        @Volatile var pictures="off"
        @Volatile var tileLabel=""
    }
    private val handler=Handler(Looper.getMainLooper())
    private val worker=Executors.newSingleThreadScheduledExecutor()
    private var reader:ImageReader?=null
    private var device:CameraDevice?=null
    private var session:CameraCaptureSession?=null
    private var wake:PowerManager.WakeLock?=null
    private var last=0L
    private var opened=0L
    private var pin=""
    private var attempts=0
    private var retry=0L
    private lateinit var detector:GuardDetector
    private var entry:EntryLens?=null
    private var people:People?=null
    private val reported=mutableSetOf<String>()
    private val visionEvents=setOf("familySeen","unmatched","personSeen","groupSeen","replayRisk","visionLost","loitering","returnVisits","possibleFall")
    private val shots=mutableListOf<Pair<String,Long>>()
    private fun capture(reason:String){
        if(captureFor(pictures,reason))shots.add(reason to SystemClock.elapsedRealtime())
    }
    private val events=ConcurrentLinkedQueue<Pair<String,Int>>()
    private fun remember(reason:String){
        // Bounded event metadata only. This file never contains camera frames or PINs.
        val recent=guardPrefs.getString("localEvents","").orEmpty().lineSequence().filter{it.isNotBlank()}.take(19)
        val line="${System.currentTimeMillis()}|$mode|$reason|${if(reason in visionEvents)0 else percent}"
        guardPrefs.edit().putString("localEvents",(sequenceOf(line)+recent).joinToString("\n")).apply()
    }
    @Volatile private var signal=""
    @Volatile private var closing=false
    @Volatile private var percent=0
    private var localId=UUID.randomUUID().toString()
    private var hub:Hub?=null
    private var key=""
    private var remoteId=""
    override fun onBind(i:Intent?)=null
    private fun update(text:String){
        if(status==text||closing)return
        status=text
        getSystemService(NotificationManager::class.java).notify(82,card(if(signal=="lost")"Relay Home · Camera stopped" else "Relay Home · Camera active",text,true))
    }
    private fun trip(reason:String) {
        if(closing||signal=="lost"||!reported.add(reason))return
        if(reason=="familySeen"){
            capture(reason)
            remember(reason)
            if(hub!=null)events.add(reason to 0)
            return
        }
        if(reason=="doorPass"&&mode=="door"&&signal.isEmpty()&&SystemClock.elapsedRealtime()<allowUntil){
            allowUntil=0;admitted=true
            remember("expected")
            if(hub!=null)events.add("expected" to percent)
            update("Watch armed · Expected passage")
            return
        }
        allowUntil=0
        signal=reason
        capture(reason)
        if(hub!=null)events.add(reason to (if(reason in visionEvents)0 else percent))
        remember(reason)
        val text=signalLabel(reason)
        InternetAlerts.warning(this)
        update(text)
        warn("$localId-$reason","Phone camera · $text")
        if(reason=="lost")releaseCamera()
    }
    override fun onStartCommand(i:Intent?,flags:Int,startId:Int):Int {
        if(instance!=null)return START_NOT_STICKY
        startForeground(82,card("Relay Home · Camera active","Preparing the watch",true))
        pin=i?.getStringExtra("pin")?:""
        if(!pin.matches(Regex("[0-9]{6}"))){stopSelf();return START_NOT_STICKY}
        instance=this
        frames=0;link=""
        guardPrefs.edit().putBoolean("camera",true).apply()
        getSystemService(NotificationManager::class.java).cancel("resume",75)
        wake=getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"RelayHome:Watch").apply{acquire()}
        mode=i!!.getStringExtra("mode")?:"item"
        allowUntil=0;admitted=false
        detector=GuardDetector(mode=="motion")
        profile=i.getStringExtra("profile")?.takeIf{it in profiles}?:"Away"
        pictures=i.getStringExtra("pictures")?.takeIf{it in pictureModes}?:"off"
        IncidentPhotos.message=""
        if(mode=="door"||mode=="window")entry=EntryLens(mode,profile)
        val vision=i.getStringExtra("vision")?:"off"
        if(vision=="people"||vision=="family"){
            analysis="Starting person detection…"
            people=People(this,vision,false,{SystemClock.elapsedRealtime()<displayedUntil},profile,i.getBooleanExtra("fallWatch",false)){detail,event,_->
                if(!closing&&signal!="lost"){
                    analysedAt=SystemClock.elapsedRealtime()
                    analysis=detail
                    if(event.isNotEmpty())trip(event)
                }
            }
        }
        val wifi=i.getStringExtra("remote")
        if(wifi!=null){
            val cfg=JSONObject(wifi)
            remoteId=cfg.getString("id")
            key=cfg.getString("token")
            hub=Hub(this,cfg.getString("ip"),cfg.getString("hash"))
            guardPrefs.edit().putString("ownWatch",remoteId).apply()
            link="Starting link"
            worker.scheduleWithFixedDelay({pulse()},0,1,TimeUnit.SECONDS)
        }
        update("Calibrating · Keep the scene still")
        opened=SystemClock.elapsedRealtime()
        last=opened
        val code=i.getIntExtra("tileCode",100)
        val tile=RecorderTile(code/100,code%100)
        tileLabel=if(tile.side==1)"" else "Tile ${tile.index+1} of ${tile.side*tile.side}"
        handler.postDelayed({openCamera(i.getBooleanExtra("front",false),i.getStringExtra("external").orEmpty(),tile)},650)
        handler.postDelayed(object:Runnable {
            override fun run(){
                if(closing||signal=="lost")return
                if(SystemClock.elapsedRealtime()-last>6000)trip("lost")
                else handler.postDelayed(this,1000)
            }
        },1000)
        return START_NOT_STICKY
    }
    private fun pulse(){
        if(closing)return
        try {
            val event=events.peek()
            val body=JSONObject().put("action","pulse").put("id",remoteId)
                .put("signal",event?.first?:JSONObject.NULL).put("percent",event?.second?:percent)
            val r=hub!!.call("camera",body,key)
            if(event!=null)events.poll()
            if(closing)return
            if(r.isNull("id"))handler.post{if(!closing)disarm(pin,false)}
            else link=if(r.optBoolean("feedLost"))"Laptop reports feed loss" else "Linked to laptop"
        }catch(_:Exception){if(!closing)link="Link lost · Check laptop"}
    }
    @SuppressLint("MissingPermission")
    private fun openCamera(front:Boolean,external:String,tile:RecorderTile){
        if(closing)return
        try{
            val manager=getSystemService(CameraManager::class.java)
            val id=checkNotNull(manager.inputId(front,external))
            require(tile.side==1||external.isNotEmpty())
            val tw=if(tile.side==1)640 else 1280
            val th=if(tile.side==1)480 else 720
            val size=manager.getCameraCharacteristics(id).get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)!!
                .getOutputSizes(ImageFormat.YUV_420_888).minByOrNull {abs(it.width-tw)+abs(it.height-th)}!!
            val output=ImageReader.newInstance(size.width,size.height,ImageFormat.YUV_420_888,3)
            val sensor=manager.getCameraCharacteristics(id).get(CameraCharacteristics.SENSOR_ORIENTATION)?:0
            val screen=getSystemService(android.view.WindowManager::class.java).defaultDisplay
            reader=output
            var previousTile:IntArray?=null
            var lastChange=SystemClock.elapsedRealtime()
            output.setOnImageAvailableListener({r->
                if(closing||reader!=r)return@setOnImageAvailableListener
                try{
                    r.acquireLatestImage()?.use {img->
                        val now=SystemClock.elapsedRealtime()
                        if(now-last<180)return@use
                        last=now;frames++
                        if(now-opened<2400)return@use
                        val region=tile.region(img.width,img.height)
                        val rotation=if(tile.side>1)0 else (sensor+(if(front)1 else -1)*screen.rotation*90+360)%360
                        if(shots.isNotEmpty()){
                            val keys=shots.filter{now-it.second in 0..2500L}.map{it.first}
                            shots.clear()
                            try{
                                if(keys.isEmpty())IncidentPhotos.message="Snapshot missed · Stale view"
                                else{
                                    val frame=People.capture(img,rotation,region)
                                    val n=maxOf(region.width(),region.height())
                                    val w=(if(rotation%180==0)region.width() else region.height())*416/n
                                    val h=(if(rotation%180==0)region.height() else region.width())*416/n
                                    IncidentPhotos.save(this,keys,profile){
                                        android.graphics.Bitmap.createBitmap(frame(),0,416,w,h,android.graphics.Bitmap.Config.RGB_565)
                                    }
                                }
                            }catch(_:Exception){IncidentPhotos.message="Unable to capture snapshot"}
                        }
                        people?.submit{
                            People.capture(img,rotation,region)
                        }
                        val plane=img.planes[0]
                        val buf=plane.buffer
                        val a=IntArray(4800){n->
                            val x=region.left+(n%80)*region.width()/80
                            val y=region.top+(n/80)*region.height()/60
                            buf.get(y*plane.rowStride+x*plane.pixelStride).toInt() and 255
                        }
                        if(tile.side>1){
                            if(!a.contentEquals(previousTile))lastChange=now
                            previousTile=a
                            if(now-lastChange>=12000){trip("lost");return@use}
                        }
                        val alert=entry?.sample(a,now)?:detector.sample(a,now)
                        percent=entry?.percent?:detector.percent
                        if(alert.isNotEmpty())trip(alert)
                        else if((entry?.ready?:detector.ready)&&signal.isEmpty()){
                            if(allowUntil!=0L&&now>=allowUntil)allowUntil=0
                            update(when{
                                admitted -> "Watch armed · Expected passage"
                                allowUntil>now -> "Watch armed · One visitor allowed"
                                mode=="door" -> "Watch armed · Door"
                                mode=="window" -> "Watch armed · Window"
                                else -> "Watch armed · Centre area"
                            })
                        }
                    }
                }catch(_:Exception){trip("lost")}
            },handler)
            manager.openCamera(id,object:CameraDevice.StateCallback(){
                override fun onOpened(cam:CameraDevice){
                    if(closing||reader!=output){cam.close();return}
                    device=cam
                    try {
                        cam.createCaptureSession(listOf(output.surface),object:CameraCaptureSession.StateCallback(){
                            override fun onConfigured(s:CameraCaptureSession){
                                if(closing||reader!=output){s.close();return}
                                session=s
                                try{
                                    val request=cam.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW)
                                    request.addTarget(output.surface)
                                    s.setRepeatingRequest(request.build(),null,handler)
                                }catch(_:Exception){trip("lost")}
                            }
                            override fun onConfigureFailed(s:CameraCaptureSession){trip("lost")}
                        },handler)
                    }catch(_:Exception){trip("lost")}
                }
                override fun onError(cam:CameraDevice,error:Int){cam.close();trip("lost")}
                override fun onDisconnected(cam:CameraDevice){cam.close();trip("lost")}
            },handler)
        }catch(_:Exception){trip("lost")}
    }
    private fun releaseCamera(){
        shots.clear();pictures="off"
        people?.close();people=null;analysis="";displayedUntil=0;analysedAt=0
        session?.close();session=null
        device?.close();device=null
        reader?.close();reader=null
        wake?.let { if(it.isHeld)it.release() }
        wake=null
    }
    private fun verify(value:String){
        val now=SystemClock.elapsedRealtime()
        require(now>=retry){"Wait 30 seconds before retrying."}
        if(value!=pin){
            attempts++
            if(attempts>=5){retry=now+30000;attempts=0}
            throw IllegalArgumentException("Incorrect watch PIN")
        }
        attempts=0;retry=0
    }
    fun visitor(value:String){
        verify(value)
        val now=SystemClock.elapsedRealtime()
        require(!closing&&mode=="door"&&entry?.ready==true&&signal.isEmpty()&&!admitted&&now>=allowUntil&&now-last<1250){
            "Allow a visitor only on a clear, active door watch before a crossing."
        }
        allowUntil=now+30000
        update("Watch armed · One visitor allowed")
    }
    fun disarm(value:String,send:Boolean=true){
        verify(value)
        closing=true
        guardPrefs.edit().putBoolean("camera",false).apply()
        releaseCamera()
        if(send && hub!=null)worker.execute{
            try{hub!!.call("camera",JSONObject().put("action","disarm").put("id",remoteId).put("pin",value),key)}
            catch(_:Exception){warn("checkLaptop","Phone stopped. Check and disarm the laptop watch.")}
        }
        stopSelf()
    }
    override fun onDestroy(){
        if(!closing&&instance===this)warn("resume","Camera stopped. Open Relay Home to rearm.")
        closing=true
        handler.removeCallbacksAndMessages(null)
        releaseCamera()
        worker.shutdown()
        if(instance===this){instance=null;status="Off";link="";frames=0;mode="";allowUntil=0;admitted=false}
        super.onDestroy()
    }
}
