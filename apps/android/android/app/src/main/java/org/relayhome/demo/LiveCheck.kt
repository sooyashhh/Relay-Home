package org.relayhome.demo

import java.security.SecureRandom
import kotlin.math.*

// Kept in sync with scripts/windows/live-check.ts. Enrollment and matching
// use only recent front-facing samples from the end of the same challenge.
internal class LiveCheck {
    private val prompts=listOf("Turn slightly to your left","Turn slightly to your right",
        "Tilt toward your left shoulder","Tilt toward your right shoulder")
    private val start="Look straight at the camera"
    private val random=SecureRandom()
    private data class Anchor(val vec:DoubleArray,val x:Double,val y:Double,val size:Double,val yaw:Double,val roll:Double)
    private var anchor:Anchor?=null
    private var steps=emptyList<Int>()
    private var at=0
    private var back=false
    private var started=0L
    private var deadline=0L
    private var last=0L
    private var until=0L
    private val centre=mutableListOf<DoubleArray>()
    fun clear(){
        anchor=null;steps=emptyList();centre.clear()
        at=0;last=0;started=0;deadline=0;until=0;back=false
    }
    fun ready(now:Long)=centre.size==3&&until>now&&now>=last&&now-last<=2600
    fun samples(now:Long):List<DoubleArray> = if(ready(now))centre else emptyList()
    fun observe(vec:DoubleArray,p:DoubleArray,now:Long):String{
        val dx=p[2]-p[0];val dy=p[3]-p[1];val size=hypot(dx,dy)
        val x=(p[0]+p[2])/2;val y=(p[1]+p[3])/2
        val yaw=((p[4]-x)*dx+(p[5]-y)*dy)/(size*size);val roll=atan2(dy,dx)
        val neutral=abs(yaw)<.115&&abs(roll)<.14
        val a=anchor
        if(!listOf(size,x,y,yaw,roll).all{it.isFinite()}||size<19){clear();return start}
        if(a!=null&&(now<last||now-last>3500||similarity(vec,a.vec)<.48||
            size<a.size*.58||size>a.size*1.65||hypot(x-a.x,y-a.y)>a.size*1.6||
            (if(until>0)now>=until else now>deadline||now-started>45000))){
            clear();return "Check restarted · $start"
        }
        if(a==null){
            if(!neutral)return start
            val pool=mutableListOf(0,1,2,3)
            steps=List(3){pool.removeAt(random.nextInt(pool.size))}
            anchor=Anchor(vec,x,y,size,yaw,roll)
            started=now;last=now;deadline=now+8500
            return prompt()
        }
        if(now-last<420)return prompt()
        last=now
        val turn=yaw-a.yaw;val tilt=roll-a.roll
        val centred=neutral&&abs(turn)<.07&&abs(tilt)<.10
        if(until>0){
            if(!centred||centre.any{similarity(it,vec)<.52}){
                clear();return "Check restarted · $start"
            }
            if(centre.size==3)centre.removeAt(0)
            centre.add(vec)
            return prompt()
        }
        if(back){
            if(centred){
                back=false;at++;deadline=now+8500
                if(at==3){until=now+15000;centre.add(vec)}
            }
        }else{
            val move=when{
                abs(turn)>=.12&&abs(tilt)<.17 -> if(turn>0)0 else 1
                abs(tilt)>=.20&&abs(turn)<.11 -> if(tilt>0)2 else 3
                else -> -1
            }
            if(move==steps[at]){back=true;deadline=now+8500}
            else if(move != -1){clear();return "Different movement · $start"}
        }
        return prompt()
    }
    private fun prompt():String{
        if(until>0)return if(centre.size<3)"Hold still · Finishing check" else "Movement check complete"
        return "${at+1}/3 · "+(if(back)"Look straight again" else prompts[steps[at]])
    }
}
