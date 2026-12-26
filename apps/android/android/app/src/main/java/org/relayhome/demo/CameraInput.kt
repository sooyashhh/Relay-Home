package org.relayhome.demo

import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.graphics.Rect

internal data class RecorderTile(val side:Int=1,val index:Int=0){
    init{require(side in 1..4&&index in 0 until side*side)}
    fun region(w:Int,h:Int):Rect {
        if(side==1)return Rect(0,0,w,h)
        val col=index%side;val row=index/side
        // Stay inside even chroma boundaries of the selected YUV tile.
        val left=((col*w+side-1)/side+3)/2*2
        val top=((row*h+side-1)/side+3)/2*2
        val box=Rect(left,top,((col+1)*w/side-2)/2*2,((row+1)*h/side-2)/2*2)
        require(box.width()>=12&&box.height()>=8)
        return box
    }
}

internal fun CameraManager.externalInputs()=cameraIdList.filter {
    getCameraCharacteristics(it).get(CameraCharacteristics.LENS_FACING)==CameraCharacteristics.LENS_FACING_EXTERNAL
}

// Do not silently point an external watch at the phone when a recorder disappears.
internal fun CameraManager.inputId(front:Boolean,external:String):String? {
    if(external.isNotEmpty())return external.takeIf{!front&&it in externalInputs()}
    val target=if(front)CameraCharacteristics.LENS_FACING_FRONT else CameraCharacteristics.LENS_FACING_BACK
    return cameraIdList.firstOrNull{getCameraCharacteristics(it).get(CameraCharacteristics.LENS_FACING)==target}
}
