package org.relayhome.demo

import android.content.Context
import android.graphics.Bitmap
import android.media.Image
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.util.concurrent.Executors
import kotlin.math.*

internal object FamilyOps {
    val executor=Executors.newSingleThreadExecutor()
    @Volatile var preview:People?=null
    private var store:FamilyVault?=null
    private var models:LocalModels?=null
    fun vault(ctx:Context)=store?:FamilyVault(ctx.applicationContext).also{store=it}
    fun engine(ctx:Context)=models?:LocalModels(ctx.applicationContext).also{models=it}
    fun edit(ctx:Context,action:String,alias:String):List<String>{
        check(CameraGuard.instance==null)
        val db=vault(ctx)
        if(action=="clear"){db.write(emptyMap());preview?.resetCheck();return emptyList()}
        val stored=db.read()
        when(action){
            "list" -> return stored.keys.toList()
            "remove" -> db.write(stored-alias)
            "add" -> {
                require(alias.matches(Regex("[\\p{L}0-9 _-]{1,24}"))&&alias.isNotBlank()&&stored.size<12)
                require(stored.keys.none{it.equals(alias,true)})
                val vector=preview?.candidate()?:error("No current individual")
                require(stored.values.none{similarity(it,vector)>.57})
                db.write(stored+(alias to vector))
            }
            else -> error("Unknown action")
        }
        preview?.resetCheck()
        return db.read().keys.toList()
    }
}

// The camera thread only copies a recent sample. Never queue an inference backlog.
internal class People(private val ctx:Context,private val mode:String,private val setup:Boolean,
    private val visible:()->Boolean={true},
    profile:String="Away",
    private val fallWatch:Boolean=false,
    private val show:(String,String,Boolean)->Unit) {
    private val posture=Posture()
    private var fell=false
    private val visits=VisitTracker(profile)
    private var empty=false
    private val ui=Handler(Looper.getMainLooper())
    private var last=0L
    private var busy=false
    @Volatile private var closed=false
    private var seen=0
    private var degraded=false
    private fun <T> optionalFace(block:()->T):T?{
        return try{block()}catch(e:Throwable){
            if(e !is Exception&&e !is LinkageError&&e !is OutOfMemoryError)throw e
            degraded=true
            null
        }
    }
    private var count=0
    private var previous=""
    private var recent=0L
    private val live=LiveCheck()
    private val automatic=AutomaticFamily()
    private val delivered=mutableSetOf<String>()
    init { if(setup&&mode=="family")FamilyOps.preview=this }
    fun close(){
        closed=true
        if(FamilyOps.preview===this)FamilyOps.preview=null
        FamilyOps.executor.execute{resetCheck()}
    }
    fun resetCheck(){live.clear();automatic.interrupt(SystemClock.elapsedRealtime());count=0;seen=0;previous=""}
    fun candidate():DoubleArray? {
        val samples=live.samples(SystemClock.elapsedRealtime())
        if(closed||!setup||mode!="family"||samples.size<3)return null
        val sum=DoubleArray(128){i->samples.sumOf{it[i]}}
        val len=sqrt(sum.sumOf{it*it})
        return DoubleArray(128){sum[it]/len}
    }
    private fun inspect(rgb:IntArray,now:Long):Pair<String,String>{
        val engine=FamilyOps.engine(ctx)
        val bodies=engine.detect(rgb,false)
        degraded=false
        val faces=if(mode=="family")optionalFace{engine.detect(rgb,true)}.orEmpty() else emptyList()
        empty=bodies.isEmpty()&&faces.isEmpty()&&!degraded
        if(now-recent>3500)resetCheck()
        recent=now
        var label=""
        val body=bodies.singleOrNull()
        val face=faces.singleOrNull()
        val aligned=body==null||face==null||
            (abs(face.x-body.x)<body.w*.63&&face.y in (body.y-body.h*.6)..(body.y+body.h*.15))
        val score=if(bodies.size<=1&&face!=null&&aligned)optionalFace{engine.spoofScore(rgb,face)} else null
        fell=posture.observe(if(fallWatch&&aligned&&faces.size<=1&&(score==null||score<.65))body else null,now)
        val vec=if(score!=null&&score<=.15&&face!=null)optionalFace{engine.feature(rgb,face)} else null
        if(vec==null||!setup)live.clear()
        var instruction=""
        var candidate=false;var pending=false;var force=false
        var result=when{
            bodies.size>1||faces.size>1||!aligned -> "groupSeen"
            score!=null&&score>=.65 -> "replayRisk"
            bodies.isEmpty()&&faces.isEmpty() -> ""
            vec==null -> "personSeen"
            else -> {
                val gallery=optionalFace{FamilyOps.vault(ctx).read()}.orEmpty()
                val ranked=gallery.map{it.key to similarity(it.value,vec)}.sortedByDescending{it.second}
                val best=ranked.firstOrNull()
                when{
                    degraded -> {live.clear();"personSeen"}
                    setup -> {instruction=live.observe(vec,face!!.points!!,now);"personSeen"}
                    best==null -> {instruction="No family profiles on this device";"personSeen"}
                    best.second<.36 -> "unmatched"
                    best.second>=.57&&best.second-(ranked.getOrNull(1)?.second?:-1.0)>=.12 -> {
                        candidate=true
                        when(automatic.observe(best.first,vec,face!!.points!!,score!!,now)){
                            "match" -> {label=best.first;"familySeen"}
                            "pending" -> {pending=true;instruction="Checking family match…";"personSeen"}
                            else -> {instruction="Person detected · Live match uncertain";"personSeen"}
                        }
                    }
                    else -> "personSeen"
                }
            }
        }
        if(!candidate&&automatic.interrupt(now,result=="replayRisk")){
            force=true
            if(result.isEmpty())result="personSeen"
        }
        if(pending){
            count=0;previous="";seen++
            if(seen<4)return instruction to ""
            force=true;instruction="Person detected · Live match uncertain"
        }
        seen=if(result.isEmpty())0 else seen+1
        val key="$result/$label"
        count=if(previous==key)count+1 else 1
        previous=key
        val confirmed=when{
            result.isEmpty() -> ""
            force||result=="familySeen"||count>=2 -> result
            seen>=3&&count==1 -> "personSeen"
            else -> ""
        }
        if(confirmed.isNotEmpty())seen=0
        val detail=when{
            degraded&&confirmed.isEmpty() -> "Face matching unavailable · Checking for people"
            degraded -> signalLabel(confirmed)+" · Face matching unavailable"
            result.isEmpty() -> "No person detected"
            confirmed=="familySeen" -> if(visible())"Possible family match · $label" else signalLabel(confirmed)
            instruction.isNotEmpty() -> instruction+(if(confirmed=="unmatched")" · No profile match" else "")
            confirmed.isEmpty() -> "Checking the view…"
            mode=="family"&&vec==null&&confirmed=="personSeen" -> "Live face unclear · Move closer in even light"
            else -> signalLabel(confirmed)
        }
        return detail to confirmed
    }
    fun submit(prepare:()->()->IntArray){
        val now=SystemClock.elapsedRealtime()
        if(closed||busy||now-last<950)return
        last=now;busy=true
        val source=try{prepare()}catch(_:Exception){null}
        val timeout=Runnable{if(!closed&&busy&&last==now)show(signalLabel("visionLost"),"visionLost",false)}
        ui.postDelayed(timeout,8000)
        FamilyOps.executor.execute{
            if(closed)return@execute
            val result=try{
                val frame=source!!.invoke()
                val reading=inspect(frame,now)
                if(SystemClock.elapsedRealtime()-now>6000)error("Stale")
                reading
            } catch(e:Throwable){
                if(e !is Exception&&e !is LinkageError&&e !is OutOfMemoryError)throw e
                resetCheck()
                signalLabel("visionLost") to "visionLost"
            }
            val partial=degraded&&result.second!="visionLost"
            if(partial)resetCheck()
            val ready=candidate()!=null
            if(result.second=="visionLost"){posture.reset();fell=false}
            val alerts=visits.observe(result.second,empty&&result.second.isEmpty(),now).toMutableList()
            if(fell)alerts.add("possibleFall")
            ui.post{
                ui.removeCallbacks(timeout)
                busy=false
                if(!closed&&partial&&delivered.add("visionLost"))show(result.first,"visionLost",false)
                if(!closed){
                    val fresh=alerts.filter{delivered.add(it)}
                    if(fresh.isEmpty())show(result.first,"",ready)
                    else fresh.forEach{show(result.first,it,ready)}
                }
            }
        }
    }
    companion object {
        // The preview is rotated by TextureView. Undo only the front preview mirror.
        fun bitmap(b:Bitmap,front:Boolean):IntArray {
            val w=b.width;val h=b.height
            val a=IntArray(w*h)
            b.getPixels(a,0,w,0,0,w,h);b.recycle()
            return IntArray(416*416){i->
                val x=i%416;val y=i/416
                if(x>=w||y>=h)0x727272 else a[y*w+(if(front)w-1-x else x)]
            }
        }
        fun capture(image:Image,rotation:Int,region:android.graphics.Rect=android.graphics.Rect(0,0,image.width,image.height)):()->IntArray {
            val w=region.width();val h=region.height()
            val planes=image.planes.map{p->
                val buf=p.buffer.duplicate()
                val data=ByteArray(buf.remaining());buf.get(data)
                Triple(data,p.rowStride,p.pixelStride)
            }
            return {
                val n=max(w,h)
                val sideways=rotation%180!=0
                val width=if(sideways)h else w
                val height=if(sideways)w else h
                fun pixel(i:Int,x:Int,y:Int):Int{
                    val (data,row,step)=planes[i]
                    return data[y*row+x*step].toInt() and 255
                }
                IntArray(416*416){i->
                    val a=i%416*n/416;val b=i/416*n/416
                    if(a>=width||b>=height)0x727272 else {
                        val x=region.left+when(rotation){90->b;180->w-1-a;270->w-1-b;else->a}
                        val y=region.top+when(rotation){90->h-1-a;180->h-1-b;270->a;else->b}
                        val l=298*(pixel(0,x,y)-16)
                        val u=pixel(1,x/2,y/2)-128;val v=pixel(2,x/2,y/2)-128
                        fun ch(value:Int)=((value+128) shr 8).coerceIn(0,255)
                        (ch(l+409*v) shl 16) or (ch(l-100*u-208*v) shl 8) or ch(l+516*u)
                    }
                }
            }
        }
    }
}
