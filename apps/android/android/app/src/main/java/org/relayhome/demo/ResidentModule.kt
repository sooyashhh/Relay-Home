package org.relayhome.demo

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.os.Build
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

private class ResidentDb(context: Context) : SQLiteOpenHelper(context, "resident.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE runs (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL, updated INTEGER NOT NULL)")
        db.execSQL("CREATE TABLE sounds (id TEXT PRIMARY KEY)")
    }
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit
}

class ResidentModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val cache = ResidentDb(context)
    private val preferences = context.getSharedPreferences("resident", Context.MODE_PRIVATE)
    override fun getName() = "RelayResident"

    @ReactMethod
    fun watchNotice(id: String, message: String, promise: Promise) {
        try {
            val ctx = reactApplicationContext
            val manager = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = "watch-alerts"
            if (Build.VERSION.SDK_INT >= 26) {
                manager.createNotificationChannel(NotificationChannel(channel, "Theft watch", NotificationManager.IMPORTANCE_HIGH))
            }
            if (!manager.areNotificationsEnabled() ||
                (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(channel).importance == NotificationManager.IMPORTANCE_NONE)) {
                promise.resolve(false)
                return
            }
            if (preferences.getBoolean("notice:"+id, false)) {
                promise.resolve(true)
                return
            }
            val open = PendingIntent.getActivity(ctx, 44, Intent(ctx, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else Notification.Builder(ctx)
            manager.notify(id, 74, builder.setContentTitle("Relay Home · Theft watch")
                .setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentText(message).setContentIntent(open)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setPriority(Notification.PRIORITY_HIGH).setAutoCancel(true).setOnlyAlertOnce(true).build())
            preferences.edit().putBoolean("notice:"+id, true).apply()
            promise.resolve(true)
        } catch (e: Exception) { promise.reject("NOTICE", e) }
    }

    override fun getConstants(): MutableMap<String, Any> =
        mutableMapOf("dark" to preferences.getBoolean("dark", false),
            "emulator" to (Build.HARDWARE == "ranchu" || Build.HARDWARE == "goldfish" || Build.MODEL.contains("sdk_gphone")))

    @ReactMethod
    fun setDark(dark: Boolean) {
        preferences.edit().putBoolean("dark", dark).apply()
        Handler(Looper.getMainLooper()).post {
            (reactApplicationContext.currentActivity as? MainActivity)?.applyTheme(dark)
        }
    }

    @ReactMethod
    fun save(id: String, json: String, promise: Promise) {
        try {
            val values = ContentValues().apply { put("id", id); put("snapshot", json); put("updated", System.currentTimeMillis()) }
            cache.writableDatabase.insertWithOnConflict("runs", null, values, SQLiteDatabase.CONFLICT_REPLACE)
            promise.resolve(null)
        } catch (e: Exception) { promise.reject("CACHE_WRITE", e) }
    }
    @ReactMethod
    fun recent(limit: Int, promise: Promise) {
        try {
            val rows = Arguments.createArray()
            cache.readableDatabase.rawQuery(
                "SELECT snapshot FROM runs ORDER BY updated DESC, rowid DESC LIMIT ?",
                arrayOf(limit.coerceIn(1, 30).toString())
            ).use {
                while (it.moveToNext()) rows.pushString(it.getString(0))
            }
            promise.resolve(rows)
        } catch (e: Exception) { promise.reject("CACHE_READ", e) }
    }
    @ReactMethod
    fun playOnce(id: String, promise: Promise) {
        try {
            val inserted = cache.writableDatabase.insertWithOnConflict("sounds", null, ContentValues().apply {put("id",id)}, SQLiteDatabase.CONFLICT_IGNORE)
            if (inserted != -1L) {
                val tone = ToneGenerator(AudioManager.STREAM_MUSIC, 50)
                tone.startTone(ToneGenerator.TONE_PROP_BEEP, 220)
                Handler(Looper.getMainLooper()).postDelayed({tone.release()}, 350)
            }
            promise.resolve(null)
        } catch (e: Exception) { promise.reject("AUDIO", e) }
    }
}

class ResidentPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(ResidentModule(context),ContinuousModule(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = listOf(WatchCameraManager())
}
