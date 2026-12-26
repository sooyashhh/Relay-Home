package org.relayhome.demo

import android.content.Context
import android.graphics.Bitmap
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Arguments
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.KeyStore
import java.util.UUID
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

// The model, camera and network queues never wait for evidence I/O.
internal object IncidentPhotos {
    val io=Executors.newSingleThreadExecutor()
    @Volatile var message=""
    private const val alias="relay.incident.photos.v1"
    private fun key(create:Boolean):SecretKey{
        val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        (store.getKey(alias,null) as? SecretKey)?.let{return it}
        require(create)
        val spec=KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()
        return KeyGenerator.getInstance("AES","AndroidKeyStore").apply{init(spec)}.generateKey()
    }
    private fun dir(c:Context)=File(c.noBackupFilesDir,"incident-photos").apply{if(!exists())check(mkdirs())}
    private fun files(c:Context)=checkNotNull(dir(c).listFiles()).filter{it.isFile&&it.extension=="sealed"}.sortedByDescending{it.name}
    fun save(c:Context,events:List<String>,profile:String,make:()->Bitmap){
        val approved=events.distinct().filter{it in evidenceKinds}
        if(approved.isEmpty())return
        val app=c.applicationContext
        val at=System.currentTimeMillis()
        io.execute{
            try{
                val frame=make()
                val bytes=ByteArrayOutputStream()
                try{check(frame.compress(Bitmap.CompressFormat.JPEG,84,bytes))}finally{frame.recycle()}
                val picture=Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP)
                for(kind in approved){
                    val json=JSONObject().put("at",at).put("kind",kind).put("profile",profile).put("image",picture)
                    val cipher=Cipher.getInstance("AES/GCM/NoPadding")
                    cipher.init(Cipher.ENCRYPT_MODE,key(true))
                    check(cipher.iv.size==12)
                    val sealed=cipher.iv+cipher.doFinal(json.toString().toByteArray())
                    val f=File(dir(app),"$at-${UUID.randomUUID()}.sealed")
                    val tmp=File(f.path+".tmp")
                    tmp.writeBytes(sealed)
                    check(tmp.renameTo(f))
                }
                files(app).drop(20).forEach{check(it.delete())}
                message="Snapshot saved on this phone"
            }catch(_:Exception){message="Snapshot unavailable · Check storage"}
        }
    }
    fun access(c:Context,action:String,id:String):Any{
        val all=files(c)
        if(action=="list")return Arguments.createArray().apply{
            all.forEach{pushString(it.name)}
        }
        val file=all.first{it.name==id}
        if(action=="remove"){check(file.delete());message="";return true}
        require(action=="view")
        val bytes=file.readBytes()
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,key(false),GCMParameterSpec(128,bytes,0,12))
        return String(cipher.doFinal(bytes,12,bytes.size-12),Charsets.UTF_8)
    }
}
