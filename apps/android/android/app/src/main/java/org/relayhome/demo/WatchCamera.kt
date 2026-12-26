package org.relayhome.demo

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Matrix
import android.graphics.SurfaceTexture
import android.hardware.camera2.*
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Surface
import android.view.TextureView
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class WatchCameraManager : SimpleViewManager<WatchCamera>() {
    override fun getName() = "RelayCamera"
    override fun createViewInstance(context: ThemedReactContext) = WatchCamera(context)
    @ReactProp(name="front")
    fun setFront(view: WatchCamera, value: Boolean) { view.front = value }
    @ReactProp(name="external")
    fun setExternal(view:WatchCamera,value:String?){view.external=value.orEmpty()}
    @ReactProp(name="tileCode",defaultInt=100)
    fun setTile(view:WatchCamera,value:Int){view.tileCode=value}
    @ReactProp(name="vision")
    fun setVision(view:WatchCamera,value:String?) { view.configure(value?:"off") }
    override fun onDropViewInstance(view: WatchCamera) {
        view.release()
        super.onDropViewInstance(view)
    }
}

// Foreground preview only. No audio, file writer or video encoder is configured.
class WatchCamera(private val react: ThemedReactContext) :
    TextureView(react), TextureView.SurfaceTextureListener, LifecycleEventListener {
    private val handler = Handler(Looper.getMainLooper())
    private val manager = react.getSystemService(Context.CAMERA_SERVICE) as CameraManager
    private var device: CameraDevice? = null
    private var session: CameraCaptureSession? = null
    private var output: Surface? = null
    private var generation = 0
    private var previous = 0L
    private var inactive = false
    private val thumbnail = Bitmap.createBitmap(96,54,Bitmap.Config.ARGB_8888)
    private val pixels = IntArray(96*54)
    var front = false
    var external = ""
    var tileCode=100
    private var tile=RecorderTile()
    private var mosaic:Bitmap?=null
    private fun selected(w:Int,h:Int,target:Bitmap?=null):Bitmap{
        if(tile.side==1)return checkNotNull(if(target==null)getBitmap(w,h) else getBitmap(target))
        val full=checkNotNull(getBitmap(checkNotNull(mosaic)))
        val dest=target?:Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
        android.graphics.Canvas(dest).drawBitmap(full,tile.region(full.width,full.height),android.graphics.Rect(0,0,w,h),null)
        return dest
    }
    companion object { var active:WatchCamera?=null }
    private var watch=""
    private var pictures="off"
    private var profile="Away"
    private val captured=mutableSetOf<String>()
    fun snapshot(id:String,key:String){
        if(inactive||watch.isEmpty()||watch!=id||!captureFor(pictures,key)||!captured.add(key))return
        if(device==null||SystemClock.elapsedRealtime()-previous>1400){IncidentPhotos.message="Snapshot missed · Stale view";return}
        try{
            val n=maxOf(width,height)
            val image=selected(maxOf(1,640*width/n),maxOf(1,640*height/n))
            IncidentPhotos.save(react,listOf(key),profile){image}
        }catch(_:Exception){IncidentPhotos.message="Unable to capture snapshot"}
    }
    private var people:People?=null
    fun configure(value:String){
        people?.close();people=null
        val enroll=value=="enroll"
        val parts=value.split(':')
        watch=parts.getOrNull(1).orEmpty()
        profile=parts.getOrNull(2)?.takeIf{it in profiles}?:"Away"
        pictures=parts.getOrNull(3)?.takeIf{it in pictureModes}?:"off"
        captured.clear()
        if(watch.isNotEmpty())active=this else if(active===this)active=null
        val mode=if(enroll)"family" else value.substringBefore(':')
        if(inactive||mode !in setOf("people","family"))return
        people=People(react,mode,enroll,profile=profile,fallWatch=watch.isNotEmpty()&&parts.getOrNull(4)=="fall"){detail,signal,ready->
            if(!inactive)event("relayVision",Arguments.createMap().apply{
                putString("detail",detail);putString("signal",signal)
                putString("session",parts.take(2).joinToString(":"));putBoolean("ready",ready)
            })
        }
    }
    init {
        surfaceTextureListener = this
        react.addLifecycleEventListener(this)
        keepScreenOn = true
    }
    private fun event(name: String, payload: Any) {
        react.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit(name,payload)
    }
    private fun closeCamera() {
        if(active===this)active=null
        people?.close();people=null
        generation++
        session?.close()
        session = null
        device?.close()
        device = null
        output?.release()
        output = null
    }
    private fun fault(reason: String) {
        closeCamera()
        if (!inactive) event("relayCameraFault",reason)
    }
    @SuppressLint("MissingPermission")
    override fun onSurfaceTextureAvailable(texture: SurfaceTexture, w: Int, h: Int) {
        if (inactive) return
        if (react.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            fault("Allow camera access first.")
            return
        }
        val version = ++generation
        try {
            val id = manager.inputId(front,external) ?: return fault("Selected camera unavailable. Check the connection or choose another input.")
            val chars = manager.getCameraCharacteristics(id)
            val choices = chars.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)
                ?.getOutputSizes(SurfaceTexture::class.java)
            tile=RecorderTile(tileCode/100,tileCode%100)
            require(tile.side==1||external.isNotEmpty())
            val tw=if(tile.side==1)640 else 1280
            val th=if(tile.side==1)480 else 720
            val size = choices?.minByOrNull { kotlin.math.abs(it.width-tw)+kotlin.math.abs(it.height-th) }
                ?: return fault("No compatible camera size.")
            texture.setDefaultBufferSize(size.width,size.height)
            val rotation = (display?.rotation ?: 0)*90
            val sensor = chars.get(CameraCharacteristics.SENSOR_ORIENTATION) ?: 0
            val turn = (sensor + (if(front) rotation else -rotation) + 360)%360
            val aspect = if (turn%180==0) size.width.toFloat()/size.height else size.height.toFloat()/size.width
            val transform = Matrix()
            val fit = aspect*h/w
            transform.setScale(if(front) -1f else 1f,1f,w/2f,h/2f)
            // The camera output buffer is already sensor-oriented by the Android preview pipeline.
            transform.postRotate(-rotation.toFloat(),w/2f,h/2f)
            transform.postScale(maxOf(1f,fit),maxOf(1f,1f/fit),w/2f,h/2f)
            if(tile.side>1){
                mosaic?.recycle()
                mosaic=Bitmap.createBitmap(size.width.coerceAtMost(1280),size.height.coerceAtMost(960),Bitmap.Config.ARGB_8888)
                setTransform(Matrix())
            }else setTransform(transform)
            val surface = Surface(texture)
            output=surface
            manager.openCamera(id,object:CameraDevice.StateCallback(){
                override fun onOpened(cam:CameraDevice){
                    if(version!=generation){cam.close();return}
                    device=cam
                    try {
                        cam.createCaptureSession(listOf(surface),object:CameraCaptureSession.StateCallback(){
                            override fun onConfigured(s:CameraCaptureSession) {
                                if(version!=generation){s.close();return}
                                session=s
                                try {
                                    val request=cam.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW)
                                    request.addTarget(surface)
                                    s.setRepeatingRequest(request.build(),null,handler)
                                }catch(e:Exception){fault("Camera preview stopped.")}
                            }
                            override fun onConfigureFailed(s:CameraCaptureSession){
                                if(version==generation) fault("Camera configuration failed.")
                            }
                        },handler)
                    }catch(e:Exception){fault("Could not start camera.")}
                }
                override fun onDisconnected(cam:CameraDevice){cam.close();if(version==generation)fault("Camera disconnected.")}
                override fun onError(cam:CameraDevice, error:Int){cam.close();if(version==generation)fault("Camera is unavailable.")}
            },handler)
        }catch(e:Exception){fault("Could not open this lens.")}
    }
    override fun onSurfaceTextureUpdated(surface:SurfaceTexture) {
        val now=SystemClock.elapsedRealtime()
        if (inactive||device==null||now-previous<185) return
        previous=now
        try { selected(96,54,thumbnail) } catch(e: Exception) {
            fault("Preview unavailable.")
            return
        }
        thumbnail.getPixels(pixels,0,96,0,0,96,54)
        val values=Arguments.createArray()
        for (p in pixels) {
            values.pushInt(((p shr 16 and 255)*3+(p shr 8 and 255)*6+(p and 255))/10)
        }
        event("relayWatchFrame",values)
        people?.submit{
            val n=maxOf(width,height)
            val bitmap=selected(maxOf(1,416*width/n),maxOf(1,416*height/n))
            val lens=front
            val convert:()->IntArray={People.bitmap(bitmap,lens)}
            convert
        }
    }
    override fun onSurfaceTextureSizeChanged(surface:SurfaceTexture,w:Int,h:Int) = Unit
    override fun onSurfaceTextureDestroyed(surface:SurfaceTexture):Boolean{closeCamera();return true}
    override fun onHostPause(){fault("Camera stopped while the app was in the background.")}
    override fun onHostResume() = Unit
    override fun onHostDestroy() = release()
    fun release(){
        if(inactive)return
        inactive=true
        closeCamera()
        surfaceTextureListener=null
        react.removeLifecycleEventListener(this)
        thumbnail.recycle()
        mosaic?.recycle();mosaic=null
        pixels.fill(0)
    }
}
