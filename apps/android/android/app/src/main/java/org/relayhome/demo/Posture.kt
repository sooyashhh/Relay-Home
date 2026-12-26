package org.relayhome.demo

import kotlin.math.abs

// Matches packages/core/src/posture.ts. No frame, face or identity is retained.
internal class Posture {
    private var last=-1L
    private var upright:LocalModels.Box?=null
    private var uprightAt=-1L
    private var standing=0
    private var low=-1L
    private var count=0
    fun reset(){
        last=-1L;low=-1L;uprightAt=-1L;standing=0;count=0;upright=null
    }
    fun observe(b:LocalModels.Box?,now:Long):Boolean{
        if(now<=last||now-last>3000)reset()
        if(b==null||b.w<20||b.h<20){reset();return false}
        last=now
        val p=upright
        if(b.h>=96&&b.h>=b.w*1.55){
            standing=if(p!=null&&abs(p.x-b.x)<p.h*.5&&abs(p.y-b.y)<p.h*.4)standing+1 else 1
            upright=b;uprightAt=now;low=-1L;count=0;return false
        }
        if(p==null||standing<2||low<0&&now-uprightAt>3000||
            abs(b.x-p.x)>p.h*.78||b.y-p.y<.22*p.h||b.y-p.y>.85*p.h||
            b.w<1.22*b.h||b.w<.53*p.h||b.h>.74*p.h){
            reset();return false
        }
        if(low<0)low=now
        count++
        if(count>=3&&now-low>=3000){reset();return true}
        return false
    }
}
