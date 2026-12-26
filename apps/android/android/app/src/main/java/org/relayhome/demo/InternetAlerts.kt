package org.relayhome.demo

import android.content.Context
import android.os.SystemClock
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import java.io.File
import java.net.URL
import java.security.KeyStore
import java.security.SecureRandom
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.net.ssl.HttpsURLConnection

// A local watch can request a generic nudge. No event data enters this object.
internal object InternetAlerts {
    private val config=Executors.newSingleThreadExecutor()
    private val network=Executors.newSingleThreadExecutor()
    private const val alias="relay.notify.v1"
    private var loaded=false
    private var unavailable=false
    private var draft=""
    private var until=0L
    private var last=-30000L
    @Volatile private var topic=""
    @Volatile private var report=""
    private fun file(c:Context)=AtomicFile(File(c.noBackupFilesDir,"notification-topic.sealed"))
    private fun key(create:Boolean):SecretKey{
        val ks=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        (ks.getKey(alias,null) as? SecretKey)?.let{return it}
        require(create)
        val spec=KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()
        return KeyGenerator.getInstance("AES","AndroidKeyStore").apply{init(spec)}.generateKey()
    }
    private fun load(c:Context){
        if(loaded)return
        loaded=true
        val store=file(c)
        if(!store.baseFile.exists())return
        try{
            val bytes=store.readFully()
            val cipher=Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE,key(false),GCMParameterSpec(128,bytes,0,12))
            val value=String(cipher.doFinal(bytes,12,bytes.size-12),Charsets.US_ASCII)
            require(value.matches(Regex("[a-f0-9]{32}")))
            topic=value
        }catch(_:Exception){unavailable=true;report="Cannot read saved topic. Remove it and set up again."}
    }
    fun command(c:Context,action:String,p:Promise){
        config.execute{
            try{
                load(c)
                val now=SystemClock.elapsedRealtime()
                if(now>=until)draft=""
                when(action){
                    "status" -> Unit
                    "create" -> {
                        check(!unavailable&&topic.isEmpty())
                        draft=ByteArray(16).also{SecureRandom().nextBytes(it)}.joinToString(""){"%02x".format(it)}
                        until=now+600000
                    }
                    "cancel" -> draft=""
                    "enable" -> {
                        check(topic.isEmpty()&&draft.isNotEmpty()&&!unavailable)
                        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
                        cipher.init(Cipher.ENCRYPT_MODE,key(true))
                        require(cipher.iv.size==12)
                        val sealed=cipher.iv+cipher.doFinal(draft.toByteArray(Charsets.US_ASCII))
                        val store=file(c)
                        val stream=store.startWrite()
                        try{stream.write(sealed);store.finishWrite(stream)}
                        catch(e:Exception){store.failWrite(stream);throw e}
                        topic=draft;draft="";last=-30000L;report="Waiting for a new camera warning"
                    }
                    "remove" -> {
                        topic="";draft="";report="";unavailable=true
                        val store=file(c)
                        store.delete()
                        check(!store.baseFile.exists())
                        unavailable=false
                    }
                    else -> error("Unexpected command")
                }
                p.resolve(Arguments.createMap().apply{
                    putBoolean("enabled",topic.isNotEmpty());putBoolean("unavailable",unavailable)
                    putString("report",report)
                    if(action=="create")putString("draft",draft)
                })
            }catch(_:Exception){p.reject("NOTIFY","Unable to update internet alerts. Restart setup.")}
        }
    }
    fun warning(c:Context){
        val app=c.applicationContext
        config.execute{
            load(app)
            val target=topic
            val now=SystemClock.elapsedRealtime()
            if(target.isEmpty()||now-last<30000)return@execute
            last=now;report="Contacting ntfy…"
            network.execute send@{
                if(topic!=target||SystemClock.elapsedRealtime()-now>15000)return@send
                var connection:HttpsURLConnection?=null
                val result=try{
                    val link=URL("https://ntfy.sh/$target").openConnection(java.net.Proxy.NO_PROXY) as HttpsURLConnection
                    connection=link
                    link.instanceFollowRedirects=false
                    link.readTimeout=5000;link.connectTimeout=4000;link.requestMethod="POST";link.doOutput=true
                    link.setRequestProperty("Content-Type","text/plain; charset=utf-8")
                    link.setRequestProperty("X-Cache","no")
                    if(topic!=target)return@send
                    link.outputStream.use{it.write("Please check the app.".toByteArray())}
                    check(link.responseCode in 200..299)
                    "Accepted by ntfy · Phone receipt unknown"
                }catch(_:Exception){"Delivery unconfirmed · Check internet and ntfy"}
                finally{connection?.disconnect()}
                if(topic==target)report=result
            }
        }
    }
}
