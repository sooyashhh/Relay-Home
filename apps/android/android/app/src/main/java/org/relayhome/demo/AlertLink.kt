package org.relayhome.demo

import android.app.*
import android.content.*
import android.os.*
import java.net.URL
import java.security.MessageDigest
import java.security.cert.CertificateException
import java.security.cert.X509Certificate
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import javax.net.ssl.*
import org.json.JSONObject
import org.json.JSONArray

internal val Context.guardPrefs get() = getSharedPreferences("continuous", Context.MODE_PRIVATE)
internal fun Context.begin(type: Class<out Service>, configure: Intent.()->Unit = {}) {
    val intent = Intent(this,type).apply(configure)
    if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
}
internal fun Context.card(title:String, body:String, ongoing:Boolean=false): Notification {
    val channel = if(ongoing) "guard-running" else "watch-alerts"
    val manager = getSystemService(NotificationManager::class.java)
    if(Build.VERSION.SDK_INT>=26) {
        manager.createNotificationChannel(NotificationChannel(channel,
            if(ongoing) "Active monitoring" else "Theft watch",
            if(ongoing) NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_HIGH))
    }
    val open=PendingIntent.getActivity(this,45,Intent(this,MainActivity::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val builder=if(Build.VERSION.SDK_INT>=26) Notification.Builder(this,channel) else Notification.Builder(this)
    return builder.setSmallIcon(android.R.drawable.ic_dialog_alert)
        .setContentTitle(title).setContentText(body).setContentIntent(open)
        .setStyle(Notification.BigTextStyle().bigText(body))
        .setOngoing(ongoing).setAutoCancel(!ongoing).setOnlyAlertOnce(ongoing)
        .setVisibility(Notification.VISIBILITY_PRIVATE).build()
}
internal fun Context.warn(id:String,body:String) {
    getSystemService(NotificationManager::class.java).notify(id,75,card("Relay Home · Theft watch",body))
}
internal fun signalLabel(key:String)=when(key){
    "changed" -> "Item area changed"
    "doorPass" -> "Motion across doorway"
    "windowPass" -> "Motion across window"
    "secondPass" -> "Another crossing detected"
    "doorChange" -> "Door view changed for 5 seconds"
    "windowChange" -> "Window view changed for 5 seconds"
    "disturbance" -> "Repeated movement near opening"
    "sustained" -> "Sustained movement near opening"
    "sceneShift" -> "Camera view shifted or obstructed"
    "detailChange" -> "Local detail changed near opening"
    "intrusion" -> "Person entered the protected area"
    "personSeen" -> "Person detected · Identity unconfirmed"
    "unmatched" -> "Face not matched · Check the visitor"
    "groupSeen" -> "Multiple people · Check everyone"
    "familySeen" -> "Possible family match"
    "visionLost" -> "Person or face analysis unavailable"
    "replayRisk" -> "Possible photo or video replay"
    "loitering" -> "Person lingering in camera view"
    "possibleFall" -> "Possible fall · Check on the person"
    "returnVisits" -> "Repeated visits within 90 seconds"
    "repeatAttempts" -> "Repeated activity at the opening"
    "movement" -> "Motion in watched area"
    "obscured" -> "View obscured or too dark"
    "lost" -> "Camera feed interrupted"
    "interrupted" -> "Watch ended unexpectedly"
    else -> "Check your watch"
}

// The preview handshake aborts before any HTTP bytes. Pairing only proceeds
// after the user compares the identity with the trusted computer.
internal class Hub(private val context:Context,val address:String, private val pin:String="") {
    private fun overlay(ip:String)=ip.startsWith("100.")&&ip.substringAfter('.').substringBefore('.').toIntOrNull()?.let{it in 64..127}==true
    init {
        val parts=address.split(".").map { it.toInt() }
        require(parts.size==4 && parts.all { it in 0..255 } && parts.joinToString(".")==address &&
            (parts[0]==10 || parts[0]==192 && parts[1]==168 || parts[0]==172 && parts[1] in 16..31 || overlay(address)))
    }
    // Never try an overlay address through a carrier or plain Wi-Fi connection.
    private fun route():android.net.Network?{
        if(!overlay(address))return null
        val cm=context.getSystemService(android.net.ConnectivityManager::class.java)
        val vpn=checkNotNull(cm.activeNetwork)
        check(cm.getNetworkCapabilities(vpn)?.hasTransport(android.net.NetworkCapabilities.TRANSPORT_VPN)==true)
        val link=checkNotNull(cm.getLinkProperties(vpn))
        check(link.linkAddresses.any{overlay(it.address.hostAddress.orEmpty())})
        val peer=java.net.InetAddress.getByName(address)
        check(link.routes.any{it.matches(peer)})
        return vpn
    }
    private fun digest(cert:X509Certificate)=MessageDigest.getInstance("SHA-256")
        .digest(cert.encoded).joinToString("") { "%02x".format(it) }
    private var seen=""
    private val ssl=SSLContext.getInstance("TLS").apply {
        init(null,arrayOf<TrustManager>(object:X509TrustManager{
            override fun checkClientTrusted(c:Array<X509Certificate>,t:String){throw CertificateException()}
            override fun getAcceptedIssuers()=emptyArray<X509Certificate>()
            override fun checkServerTrusted(c:Array<X509Certificate>,t:String){
                c.first().checkValidity()
                seen=digest(c.first())
                if(pin.isEmpty()||seen!=pin)throw CertificateException("Check laptop identity")
            }
        }),null)
    }
    fun inspect():String {
        require(pin.isEmpty())
        try {
            (ssl.socketFactory.createSocket() as SSLSocket).use {
                route()?.bindSocket(it)
                it.soTimeout=4500
                it.connect(java.net.InetSocketAddress(address,4318),4500)
                it.startHandshake()
            }
        }catch(_:SSLException){}
        require(seen.length==64)
        return seen
    }
    fun call(path:String,body:JSONObject,token:String=""):JSONObject {
        require(pin.length==64)
        val url=URL("https://$address:4318/$path")
        val c=(route()?.openConnection(url,java.net.Proxy.NO_PROXY)?:url.openConnection(java.net.Proxy.NO_PROXY)) as HttpsURLConnection
        try {
            c.sslSocketFactory=ssl.socketFactory
            c.hostnameVerifier=HostnameVerifier { host,session ->
                host==address && digest(session.peerCertificates[0] as X509Certificate)==pin
            }
            c.instanceFollowRedirects=false
            c.connectTimeout=4000
            c.readTimeout=5000
            c.requestMethod="POST"
            c.doOutput=true
            c.setRequestProperty("Content-Type","application/json")
            if(token.isNotEmpty())c.setRequestProperty("Authorization","Bearer $token")
            c.outputStream.use { it.write(body.toString().toByteArray()) }
            if(c.responseCode==401)throw SecurityException("Pair again")
            check(c.responseCode==200)
            return JSONObject(c.inputStream.bufferedReader().use { it.readText() })
        }finally{c.disconnect()}
    }
}

class AlertLink:Service(){
    companion object { @Volatile var status="Off" }
    private val worker=Executors.newSingleThreadScheduledExecutor()
    private var failedAt=0L
    private var lastCheck=""
    private var receipt=""
    private var sosReceipt=""
    private val eventReceipts=linkedSetOf<String>()
    @Volatile private var closed=false
    private var started=false
    override fun onBind(i:Intent?)=null
    private fun display(text:String){
        if(!closed && status!=text){
            status=text
            getSystemService(NotificationManager::class.java).notify(81,card("Relay Home · Wi-Fi alerts",text,true))
        }
    }
    override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int {
        startForeground(81,card("Relay Home · Wi-Fi alerts",if(started)status else "Connecting to laptop",true))
        if(!guardPrefs.getBoolean("listen",false)){stopSelf();return START_NOT_STICKY}
        if(!started){
            started=true
            worker.scheduleWithFixedDelay({poll()},0,3,TimeUnit.SECONDS)
        }
        return START_STICKY
    }
    private fun poll(){
        try {
            val prefs=guardPrefs
            val token=prefs.getString("token","")!!
            val hub=Hub(this,prefs.getString("ip","")!!,prefs.getString("hash","")!!)
            val request=JSONObject().put("checks",true)
            request.put("sosCapable",true)
            request.put("eventReceipts",true)
            val sentReceipts=eventReceipts.take(12)
            request.put("receivedEvents",JSONArray(sentReceipts))
            if(sosReceipt.isNotEmpty())request.put("sosReceipt",sosReceipt)
            if(receipt.isNotEmpty())request.put("receipt",receipt)
            val result=hub.call("status",request,token)
            if(closed||prefs.getString("token","")!=token)return
            eventReceipts.removeAll(sentReceipts.toSet())
            val sos=result.optString("sos","")
            if(sos.matches(Regex("[a-f0-9]{32}"))&&sos!=sosReceipt){
                Emergency.received=System.currentTimeMillis()
                val notifications=getSystemService(NotificationManager::class.java)
                val tag="sos-"+sos
                try{
                    notifications.notify(tag,76,card("Relay Home · SOS","Your paired laptop is requesting help. Check on the household."))
                    if(notifications.activeNotifications.any{it.id==76&&it.tag==tag})sosReceipt=sos
                }catch(_:Exception){ /* No receipt when notification delivery is blocked. */ }
            }
            val check=result.optString("check","")
            if(check.matches(Regex("[a-f0-9]{32}"))){
                val manager=getSystemService(NotificationManager::class.java)
                if(check!=lastCheck){
                    lastCheck=check
                    receipt=""
                    manager.notify("check-"+check,75,card("Relay Home · Test alert",
                        "Your laptop can reach this phone. This is a connection test."))
                }
                // Confirm the exact notification appeared in Android's active list.
                if(manager.activeNotifications.any { it.id==75 && it.tag=="check-"+check })receipt=check
            }else receipt=""
            val events=result.getJSONArray("events")
            val prior=prefs.getStringSet("events",emptySet())!!.toMutableSet()
            val recent=mutableSetOf<String>()
            val notifications=getSystemService(NotificationManager::class.java)
            val active=notifications.activeNotifications.filter { it.id==75 }.map { it.tag }.toSet()
            for(i in 0 until events.length()){
                val e=events.getJSONObject(i)
                val legacy=e.getString("id")+"-"+e.getString("kind")
                val key=if(e.getString("kind") in setOf("intrusion","lost"))e.optString("eventId",legacy) else legacy
                recent.add(key)
                if(e.optString("source")=="laptop"&&key in active&&e.has("eventId")){
                    val eventId=e.getString("eventId")
                    if(!prior.contains("receipt-"+eventId))eventReceipts.add(eventId)
                    recent.add("receipt-"+eventId)
                }
                if(prior.add(key) && prefs.getString("ownWatch","")!=e.getString("id")){
                    val source=if(e.optString("source")=="phone") "Phone" else "Laptop"
                    val area=when(e.optString("mode")){"door"->" door";"window"->" window";else->""}
                    warn(key,"$source$area · "+signalLabel(e.getString("kind")))
                }
            }
            if(prefs.getStringSet("events",emptySet())!=recent)prefs.edit().putStringSet("events",recent).apply()
            if(failedAt!=0L)getSystemService(NotificationManager::class.java).cancel("link",75)
            failedAt=0
            val source=if(result.optString("source")=="phone") "Phone" else "Laptop"
            val summary=when {
                !result.getBoolean("armed") -> "Connected · No active watch"
                result.optBoolean("feedLost") -> "Connected · Feed interrupted"
                !result.isNull("alarm") -> "$source · "+signalLabel(result.getString("alarm"))
                else -> "$source · Watch armed"
            }
            display(summary)
        }catch(e:Exception){
            if(closed)return
            val now=SystemClock.elapsedRealtime()
            if(failedAt==0L)failedAt=now
            val message=if(e is SecurityException)"Access revoked · Pair again" else "Laptop unavailable · Retrying"
            display(message)
            if(failedAt>0 && (now-failedAt>=8000||e is SecurityException)){
                warn("link",message)
                failedAt=-1
            }
        }
    }
    override fun onDestroy(){
        closed=true
        worker.shutdownNow()
        status="Off"
        super.onDestroy()
    }
}
class Recover:BroadcastReceiver(){
    override fun onReceive(c:Context,i:Intent){
        if(i.action!=Intent.ACTION_BOOT_COMPLETED && i.action!=Intent.ACTION_MY_PACKAGE_REPLACED)return
        if(c.guardPrefs.getBoolean("camera",false))c.warn("resume","Monitoring interrupted. Open Relay Home to rearm the camera.")
        if(c.guardPrefs.getBoolean("listen",false)){
            try{c.begin(AlertLink::class.java)}catch(_:Exception){c.warn("resumeLink","Open Relay Home to restore laptop alerts.")}
        }
    }
}
