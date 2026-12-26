package org.relayhome.demo

import android.app.NotificationManager
import android.content.Intent
import android.os.Handler
import android.os.Looper
import com.facebook.react.bridge.*
import org.json.JSONObject
import java.util.concurrent.Executors

class ContinuousModule(private val ctx:ReactApplicationContext):ReactContextBaseJavaModule(ctx){
    private val executor=Executors.newSingleThreadExecutor()
    private val ui=Handler(Looper.getMainLooper())
    private val prefs get()=ctx.guardPrefs
    override fun getName()="RelayGuard"
    @ReactMethod fun internet(command:String,p:Promise){
        InternetAlerts.command(ctx.applicationContext,command,p)
    }
    @ReactMethod fun foregroundWarning(){
        if(WatchCamera.active!=null)InternetAlerts.warning(ctx.applicationContext)
    }
    override fun invalidate(){executor.shutdown();super.invalidate()}
    @ReactMethod fun emergency(action:String,p:Promise){
        ui.post{
            if(action=="stop"){Emergency.stop();p.resolve("Local alarm stopped");return@post}
            if(action=="status"){
                p.resolve(Arguments.createMap().apply{
                    putBoolean("ringing",Emergency.until>android.os.SystemClock.elapsedRealtime())
                    putDouble("received",Emergency.received.toDouble())
                })
                return@post
            }
            if(action!="loud"&&action!="silent"){p.reject("SOS","Unknown emergency action");return@post}
            val sound=if(action=="silent")"Silent on this phone" else if(Emergency.ring())"Local alarm requested" else "Alarm unavailable"
            val token=prefs.getString("token","").orEmpty()
            val ip=prefs.getString("ip","").orEmpty()
            val hash=prefs.getString("hash","").orEmpty()
            if(token.isEmpty()){p.resolve("$sound · No laptop paired");return@post}
            executor.execute{
                try{
                    val id=java.util.UUID.randomUUID().toString()
                    val answer=Hub(ctx,ip,hash).call("sos",JSONObject().put("id",id),token)
                    check(answer.optString("received")==id)
                    p.resolve("$sound · Laptop service received SOS")
                }catch(_:Exception){p.resolve("$sound · Laptop receipt unconfirmed")}
            }
        }
    }
    @ReactMethod fun showCheck(on:Boolean){
        ui.post{
            CameraGuard.displayedUntil=if(on&&ctx.currentActivity?.hasWindowFocus()==true&&CameraGuard.instance!=null)
                android.os.SystemClock.elapsedRealtime()+1800 else 0L
        }
    }
    @ReactMethod fun state(p:Promise){
        p.resolve(Arguments.createMap().apply{
            putString("camera",CameraGuard.status)
            putString("profile",CameraGuard.profile)
            putString("pictures",CameraGuard.pictures)
            putString("tileLabel",CameraGuard.tileLabel)
            putString("photoStatus",IncidentPhotos.message)
            putString("analysis",if(android.os.SystemClock.elapsedRealtime()-CameraGuard.analysedAt<3000)CameraGuard.analysis else "")
            putString("link",CameraGuard.link)
            putInt("frames",CameraGuard.frames)
            putString("mode",CameraGuard.mode)
            putInt("allowSeconds",((CameraGuard.allowUntil-android.os.SystemClock.elapsedRealtime()+999)/1000).coerceIn(0L,30L).toInt())
            putBoolean("admitted",CameraGuard.admitted)
            putString("localEvents",prefs.getString("localEvents",""))
            putBoolean("interrupted",CameraGuard.instance==null&&prefs.getBoolean("camera",false))
            putString("receiver",AlertLink.status)
            putString("ip",prefs.getString("ip",""))
            putBoolean("listen",prefs.getBoolean("listen",false))
        })
    }
    @ReactMethod fun inspect(ip:String,p:Promise){
        executor.execute{
            try{p.resolve(Hub(ctx,ip).inspect())}
            catch(_:Exception){p.reject("HUB","Laptop not found. Check the address and connect both devices to the same Wi-Fi or private VPN.")}
        }
    }
    @ReactMethod fun pair(ip:String,hash:String,code:String,p:Promise){
        executor.execute{
            try {
                val token=Hub(ctx,ip,hash).call("pair",JSONObject().put("code",code)).getString("token")
                prefs.edit().putString("ip",ip).putString("hash",hash).putString("token",token)
                    .remove("events").apply()
                listening(true,p)
            }catch(_:Exception){p.reject("PAIR","Pairing failed. Get a new code from Pair Android on Windows, then check the laptop identity again.")}
        }
    }
    @ReactMethod fun listening(on:Boolean,p:Promise){
        ui.post{
            try{
                require(!on||prefs.contains("token"))
                prefs.edit().putBoolean("listen",on).apply()
                if(on)ctx.begin(AlertLink::class.java) else ctx.stopService(Intent(ctx,AlertLink::class.java))
                p.resolve(true)
            }catch(_:Exception){
                prefs.edit().putBoolean("listen",false).apply()
                p.reject("SERVICE","Open Relay Home and allow notifications to resume.")
            }
        }
    }
    @ReactMethod fun forget(p:Promise){
        prefs.edit().remove("token").remove("ip").remove("hash").remove("events").apply()
        ctx.getSystemService(NotificationManager::class.java).cancel("link",75)
        listening(false,p)
    }
    @ReactMethod fun family(action:String,alias:String,p:Promise){
        FamilyOps.executor.execute{
            try{
                val names=FamilyOps.edit(ctx,action,alias.trim())
                p.resolve(Arguments.createArray().apply{names.forEach{pushString(it)}})
            }catch(_:Exception){
                p.reject("FAMILY",if(action=="add")"Complete a fresh movement check and use a unique nickname. Check for an existing match or a full list." else "Family profiles unavailable. Check device storage or clear profiles.")
            }
        }
    }
    @ReactMethod fun snapshot(id:String,kind:String){ui.post{WatchCamera.active?.snapshot(id,kind)}}
    @ReactMethod fun photos(action:String,id:String,p:Promise){
        IncidentPhotos.io.execute{
            try{p.resolve(IncidentPhotos.access(ctx,action,id))}
            catch(_:Exception){p.reject("PHOTO","Could not open local snapshots. Check storage.")}
        }
    }
    @ReactMethod fun externalInputs(p:Promise){
        executor.execute{
            try{
                val ids=ctx.getSystemService(android.hardware.camera2.CameraManager::class.java).externalInputs()
                p.resolve(Arguments.createArray().apply{ids.forEach{pushString(it)}})
            }catch(_:Exception){p.reject("INPUT","Could not list external cameras.")}
        }
    }
    @ReactMethod fun arm(pin:String,front:Boolean,mode:String,code:String,vision:String,profile:String,pictures:String,external:String,fallWatch:Boolean,tileCode:Int,p:Promise){
        executor.execute{
            var remote:JSONObject?=null
            var hub:Hub?=null
            try {
                require(pin.matches(Regex("[0-9]{6}"))&&CameraGuard.instance==null)
                require(mode in setOf("item","motion","door","window"))
                require(vision in setOf("off","people","family"))
                require(profile in profiles&&pictures in pictureModes)
                require(RecorderTile(tileCode/100,tileCode%100).side==1||external.isNotEmpty())
                if(external.isNotEmpty())require(ctx.getSystemService(android.hardware.camera2.CameraManager::class.java).inputId(front,external)!=null)
                if(code.isNotEmpty()){
                    val ip=prefs.getString("ip","")!!
                    val hash=prefs.getString("hash","")!!
                    hub=Hub(ctx,ip,hash)
                    remote=hub.call("arm",JSONObject().put("code",code).put("pin",pin).put("mode",mode),
                        prefs.getString("token","")!!).put("ip",ip).put("hash",hash)
                }
                check(ctx.currentActivity!=null && !ctx.currentActivity!!.isFinishing)
                ctx.begin(CameraGuard::class.java){
                    putExtra("pin",pin)
                    putExtra("front",front)
                    putExtra("external",external)
                    putExtra("tileCode",tileCode)
                    putExtra("fallWatch",fallWatch)
                    putExtra("mode",mode)
                    putExtra("vision",vision)
                    putExtra("profile",profile)
                    putExtra("pictures",pictures)
                    if(remote!=null)putExtra("remote",remote.toString())
                }
                p.resolve(true)
            }catch(_:Exception){
                if(remote!=null)try{
                    hub?.call("camera",JSONObject().put("action","disarm").put("pin",pin).put("id",remote.getString("id")),remote.getString("token"))
                }catch(_:Exception){}
                p.reject("ARM","Unable to start. Check camera access and, for linked mode, use a fresh camera code.")
            }
        }
    }
    @ReactMethod fun visitor(pin:String,p:Promise){
        ui.post{
            try{
                (CameraGuard.instance?:error("Watch already stopped")).visitor(pin)
                p.resolve(true)
            }catch(e:Exception){p.reject("PIN",e.message)}
        }
    }
    @ReactMethod fun disarm(pin:String,p:Promise){
        ui.post{
            try{
                val active=CameraGuard.instance?:error("Watch already stopped")
                active.disarm(pin)
                p.resolve(true)
            }catch(e:Exception){p.reject("PIN",e.message)}
        }
    }
}
