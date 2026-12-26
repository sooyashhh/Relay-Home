package org.relayhome.demo

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import android.os.SystemClock

// A user-initiated local signal, independent of watch and notification state.
internal object Emergency {
    private val ui=Handler(Looper.getMainLooper())
    private var player:ToneGenerator?=null
    @Volatile var until=0L
    @Volatile var received=0L
    private val pulse=object:Runnable{
        override fun run(){
            if(SystemClock.elapsedRealtime()>=until){stop();return}
            try{player?.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD,700)}
            catch(_:Exception){stop();return}
            ui.postDelayed(this,1100)
        }
    }
    fun ring():Boolean{
        stop()
        return try {
            player=ToneGenerator(AudioManager.STREAM_ALARM,85)
            until=SystemClock.elapsedRealtime()+20000
            pulse.run()
            player!=null
        }catch(_:Exception){stop();false}
    }
    fun stop(){
        ui.removeCallbacks(pulse)
        until=0
        player?.release();player=null
    }
}
