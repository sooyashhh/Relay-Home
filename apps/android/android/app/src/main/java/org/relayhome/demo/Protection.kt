package org.relayhome.demo

internal val profiles=setOf("Home","Away","Night")
internal val pictureModes=setOf("off","priority")
// Only capture explicit incident categories. Ordinary visits are alert-only.
internal val evidenceKinds=setOf("sceneShift","obscured","replayRisk","repeatAttempts")
internal fun captureFor(choice:String,key:String)=choice=="priority"&&key in evidenceKinds

// Equivalent to VisitTracker in packages/core/src/protection.ts.
internal class VisitTracker(private val profile:String){
    private var start=-1L
    private var last=-1L
    private var clearAt=-1L
    private val visits=mutableListOf<Long>()
    private var reported=false
    fun observe(kind:String,empty:Boolean,now:Long):List<String>{
        if(last>=0&&(now<=last||now-last>3500||kind=="visionLost")){
            start=-1;clearAt=-1;visits.clear();reported=false
        }
        last=now
        visits.removeAll{now-it>90000}
        val signals=mutableListOf<String>()
        if(kind=="familySeen"){
            start=-1;clearAt=-1;reported=false
            return listOf(kind)
        }
        if(empty){
            if(clearAt<0)clearAt=now
            if(now-clearAt>=3500){start=-1;reported=false}
        }else if(kind in setOf("personSeen","unmatched","groupSeen","replayRisk")){
            clearAt=-1
            if(start<0){
                start=now;visits.add(now)
                if(visits.size>=(if(profile=="Night")2 else 3))signals.add("returnVisits")
            }
            val linger=when(profile){"Home"->30000L;"Night"->8000L;else->15000L}
            if(!reported&&now-start>=linger){reported=true;signals.add("loitering")}
        }
        if(kind.isNotEmpty()&&!(kind=="personSeen"&&profile=="Home"&&now-start<8000))signals.add(0,kind)
        return signals
    }
}
