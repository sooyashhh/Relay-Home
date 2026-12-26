package org.relayhome.demo

import kotlin.math.abs

// Camera2 service counterpart to packages/core/src/entry-lens.ts.
// Both axes are evaluated, so device rotation does not change the pass rule.
internal class EntryLens(private val mode:String,private val profile:String="Away") {
    private val attempts=mutableListOf<Long>()
    private val bands=IntArray(4800){n->
        val x=n%80-16;val y=n/80-12
        if(x in 0..47&&y in 0..35)(y/12)*3+x/16 else -1
    }
    private val count=48*36
    private val outside=4800-count
    private val seen=mutableSetOf<String>()
    private val from=IntArray(2){-1}
    private val at=LongArray(2)
    private val middle=BooleanArray(2)
    private val hits=IntArray(6)
    private val altered=IntArray(9)
    private val edges=IntArray(9)
    private val detailSince=LongArray(9){-1L}
    private var reference:IntArray?=null
    private var prior:IntArray?=null
    private var last=-1L
    private var blind=-1L
    private var wide=-1L
    private var changed=-1L
    private var moving=-1L
    private var quiet=-1L
    private var latched=false
    private var crossed=false
    private var burst=-1L
    private var lastMotion=-1L
    var percent=0
        private set
    val ready get()=reference!=null
    private fun once(key:String)=if(seen.add(key))key else ""
    private fun resetMotion(){
        attempts.clear()
        from.fill(-1);middle.fill(false);detailSince.fill(-1)
        moving=-1;quiet=-1;lastMotion=-1;burst=-1;latched=false
    }
    fun sample(frame:IntArray,now:Long):String {
        if(last<0||now<=last||now-last>1250){
            resetMotion();blind=-1;wide=-1;changed=-1;prior=frame
        }
        last=now
        val base=reference?:frame
        val previous=prior?:frame
        var bias=0;var delta=0;var total=0;var squares=0
        for(i in frame.indices){
            if(bands[i]<0){bias+=frame[i]-base[i];delta+=frame[i]-previous[i]}
            else{total+=frame[i];squares+=frame[i]*frame[i]}
        }
        val shift=(bias.toDouble()/outside).coerceIn(-42.0,42.0)
        val drift=(delta.toDouble()/outside).coerceIn(-42.0,42.0)
        hits.fill(0);edges.fill(0);altered.fill(0)
        var moved=0;var different=0;var surround=0
        for(i in frame.indices){
            val a=bands[i]
            val diff=abs(frame[i]-base[i]-shift)>29
            if(a<0){if(diff)surround++;continue}
            if(diff){
                different++;altered[a]++
                val d=frame[i]-base[i]
                if(abs(d-frame[i-1]+base[i-1])>38||abs(d-frame[i-80]+base[i-80])>38)edges[a]++
            }
            if(abs(frame[i]-previous[i]-drift)>23){
                moved++;hits[a%3]++;hits[3+a/3]++
            }
        }
        prior=frame
        val mean=total.toDouble()/count
        percent=(different*100+count/2)/count
        if(mean<12||mean>246||squares.toDouble()/count-mean*mean<13){
            if(blind<0)blind=now
            changed=-1;wide=-1;resetMotion()
            return if(now-blind>=1500)once("obscured") else ""
        }
        blind=-1
        if(reference==null){reference=frame;prior=frame;return ""}
        if(surround*100>=outside*43){
            if(wide<0)wide=now
            resetMotion();changed=-1
            return if(now-wide>=1800)once("sceneShift") else ""
        }
        wide=-1
        if(percent<18)changed=-1 else if(changed<0)changed=now
        val active=moved*100>=count*6
        var detail=false
        val area=count/9
        for(i in 0..8){
            val stable=!active&&percent<18&&altered[i]*100>=area*18&&edges[i]*100>=area*8
            if(!stable)detailSince[i]=-1
            else if(detailSince[i]<0)detailSince[i]=now
            else if(now-detailSince[i]>=4000)detail=true
        }
        var pass=false;var repeated=false
        if(!active){
            if(quiet<0)quiet=now
            if(now-quiet>=600){latched=false;moving=-1}
            if(now-quiet>=900)from.fill(-1)
        }else{
            if(moving<0)moving=now
            if(!latched){
                for(axis in 0..1){
                    val k=axis*3
                    fun hit(i:Int)=hits[k+i]*100>=count/3*14
                    val left=hit(0);val right=hit(2)
                    if(from[axis]>=0&&now-at[axis]>2600)from[axis]=-1
                    if(from[axis]<0){
                        if(left!=right){
                            from[axis]=if(left)0 else 2
                            at[axis]=now;middle[axis]=hit(1)
                        }
                    }else{
                        middle[axis]=middle[axis]||hit(1)
                        if(middle[axis]&&now-at[axis]>=160&&hit(2-from[axis])&&!hit(from[axis]))pass=true
                    }
                }
                if(pass){latched=true;burst=-1;from.fill(-1)}
                else if(moved*100>=count*10&&(lastMotion<0||now-lastMotion>=700)){
                    attempts.removeAll{now-it>90000}
                    attempts.add(now)
                    repeated=burst>=0&&now-burst<=4000;burst=now
                }
            }
            quiet=-1;lastMotion=now
        }
        if(pass){
            val key=if(crossed)"secondPass" else if(mode=="door")"doorPass" else "windowPass"
            crossed=true
            return once(key)
        }
        val change=if(mode=="door")"doorChange" else "windowChange"
        if(changed>=0&&now-changed>=5000&&change !in seen)return once(change)
        if(repeated&&"disturbance" !in seen)return once("disturbance")
        if(attempts.size>=(if(profile=="Home")4 else 3)&&"repeatAttempts" !in seen)return once("repeatAttempts")
        if(detail&&"detailChange" !in seen)return once("detailChange")
        if(moving>=0&&now-moving>=3200&&active)return once("sustained")
        return ""
    }
}
