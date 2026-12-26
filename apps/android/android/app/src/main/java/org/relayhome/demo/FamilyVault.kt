package org.relayhome.demo

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

internal typealias Profiles=Map<String,DoubleArray>
internal fun similarity(a:DoubleArray,b:DoubleArray)=a.indices.sumOf{a[it]*b[it]}

// Called only by the vision executor. No face images, cloud backup or sync.
internal class FamilyVault(context:Context){
    private val file=AtomicFile(File(context.noBackupFilesDir,"family-v1.bin"))
    private val alias="relay.family.sface.v1"
    private fun key(create:Boolean):SecretKey{
        val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        (store.getKey(alias,null) as? SecretKey)?.let{return it}
        require(create)
        val spec=KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()
        return KeyGenerator.getInstance("AES","AndroidKeyStore").apply{init(spec)}.generateKey()
    }
    private var cache:Profiles?=null
    fun read():Profiles {
        cache?.let{return it}
        if(!file.baseFile.exists())return emptyMap()
        val bytes=file.readFully()
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,key(false),GCMParameterSpec(128,bytes,0,12))
        val json=JSONObject(String(cipher.doFinal(bytes,12,bytes.size-12),Charsets.UTF_8))
        return json.keys().asSequence().associateWith {name->
            val list=json.getJSONArray(name)
            require(list.length()==128)
            DoubleArray(128){list.getDouble(it)}
        }.also{cache=it}
    }
    fun write(profiles:Profiles){
        if(profiles.isEmpty()){
            file.delete()
            cache=null
            check(!file.baseFile.exists())
            return
        }
        val data=JSONObject()
        for((name,v) in profiles)data.put(name,JSONArray(v.toList()))
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key(true))
        require(cipher.iv.size==12)
        val bytes=cipher.iv+cipher.doFinal(data.toString().toByteArray())
        val out=file.startWrite()
        try{out.write(bytes);file.finishWrite(out)}catch(e:Exception){file.failWrite(out);throw e}
        cache=profiles
    }
}
