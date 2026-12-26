package org.relayhome.demo

import kotlin.math.*

// Same time window and limits as scripts/windows/automatic-family.ts.
// All evidence is local to the current face and watch.
internal class AutomaticFamily {
    private data class Observation(val name:String,val at:Long,val vec:DoubleArray,val score:Double,
        val size:Double,val x:Double,val y:Double,val nose:Double,val mouth:Double,val span:Double)
    private val frames=mutableListOf<Observation>()
    private var waiting=0
    private var blockedUntil=0L
    fun clear(){frames.clear();waiting=0;blockedUntil=0}
    fun interrupt(now:Long,risk:Boolean=false):Boolean{
        val unfinished=waiting>=2
        frames.clear();waiting=0
        if(risk)blockedUntil=now+8000
        return unfinished
    }
    fun observe(name:String,vec:DoubleArray,p:DoubleArray,score:Double,now:Long):String{
        val dx=p[2]-p[0];val dy=p[3]-p[1];val size=hypot(dx,dy)
        val x=(p[0]+p[2])/2;val y=(p[1]+p[3])/2
        val nose=((p[4]-x)*dx+(p[5]-y)*dy)/(size*size)
        val mouth=(((p[7]+p[9])/2-y)*dx-((p[6]+p[8])/2-x)*dy)/(size*size)
        val span=hypot(p[8]-p[6],p[9]-p[7])/size
        val prev=frames.lastOrNull()
        val invalid=now<blockedUntil||size<22||!p.all{it.isFinite()}||!score.isFinite()||
            score>.15||score<0||abs(nose)>.24||
            (prev!=null&&(now-prev.at !in 420L..2600L||prev.name!=name||
            hypot(x-prev.x,y-prev.y)>.95*prev.size||size<prev.size*.68||size>prev.size*1.47))||
            frames.any{
                val sim=similarity(it.vec,vec)
                !sim.isFinite()||sim<.55||sim>.99995
            }
        if(invalid){interrupt(now);return "uncertain"}
        frames.add(Observation(name,now,vec,score,size,x,y,nose,mouth,span))
        if(frames.size>4)frames.removeAt(0)
        waiting++
        val first=frames.first()
        if(frames.size<4)return "pending"
        val varied=frames.any{abs(it.nose-first.nose)>=.018||abs(it.mouth-first.mouth)>=.025||abs(it.span-first.span)>=.025}
        if(now-first.at !in 1800L..6000L||!varied||frames.sumOf{it.score}>.36)return "uncertain"
        waiting=0
        return "match"
    }
}
