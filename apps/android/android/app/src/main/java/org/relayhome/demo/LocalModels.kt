package org.relayhome.demo

import ai.onnxruntime.*
import android.content.Context
import java.nio.FloatBuffer
import kotlin.math.*

// Inference runs on a single worker. Input is upright RGB, aspect-preserved in a
// 416 square. Coordinates and five YuNet landmarks use the same 416-pixel space.
internal class LocalModels(private val app:Context) {
    private val env by lazy { OrtEnvironment.getEnvironment() }
    private val models=mutableMapOf<String,OrtSession>()
    private fun run(key:String, size:Int, pixels:FloatArray):Map<String,FloatArray>{
        val model=models.getOrPut(key){
            val bytes=app.assets.open("$key.onnx").use{it.readBytes()}
            OrtSession.SessionOptions().use{ options ->
                options.setIntraOpNumThreads(2)
                options.setInterOpNumThreads(1)
                env.createSession(bytes,options)
            }
        }
        val n=size.toLong()
        OnnxTensor.createTensor(env,FloatBuffer.wrap(pixels),longArrayOf(1,3,n,n)).use { input ->
            model.run(mapOf(model.inputNames.first() to input)).use{ result ->
                return result.associate { entry ->
                    val b=(entry.value as OnnxTensor).floatBuffer
                    entry.key to FloatArray(b.remaining()).also{ b.get(it) }
                }
            }
        }
    }
    class Box(val x:Double,val y:Double,val w:Double,val h:Double,val score:Double,val points:DoubleArray?=null){
        fun overlaps(b:Box):Boolean{
            val dx=max(0.0,min(x+w/2,b.x+b.w/2)-max(x-w/2,b.x-b.w/2))
            val dy=max(0.0,min(y+h/2,b.y+b.h/2)-max(y-h/2,b.y-b.h/2))
            return dx*dy > .45*(w*h+b.w*b.h-dx*dy)
        }
    }
    private fun bgr(rgb:IntArray,size:Int):FloatArray{
        val area=size*size
        val out=FloatArray(area*3)
        for(y in 0 until size)for(x in 0 until size){
            val p=rgb[(y*416/size)*416+x*416/size]
            val i=y*size+x
            out[i]=(p and 255).toFloat()
            out[area+i]=((p shr 8) and 255).toFloat()
            out[2*area+i]=((p shr 16) and 255).toFloat()
        }
        return out
    }
    fun detect(rgb:IntArray,face:Boolean):List<Box>{
        val size=if(face)640 else 416
        val output=run(if(face)"face" else "person",size,bgr(rgb,size))
        val boxes=mutableListOf<Box>()
        var offset=0
        for(stride in listOf(8,16,32)){
            val side=size/stride
            val step=416.0/side
            val pos=if(face)output.getValue("bbox_$stride") else output.getValue("output")
            val cls=output["cls_$stride"]
            val obj=output["obj_$stride"]
            val kps=output["kps_$stride"]
            for(i in 0 until side*side){
                val j=if(face)i*4 else (i+offset)*85
                val score=if(face)sqrt(max(0.0,cls!![i].toDouble()*obj!![i])) else pos[j+4].toDouble()*pos[j+5]
                if(!score.isFinite()||score<(if(face).78 else .48))continue
                val col=i%side
                val row=i/side
                val pts=if(face)DoubleArray(10){k->((if(k%2==0)col else row)+kps!![10*i+k])*step} else null
                boxes.add(Box((col+pos[j])*step,(row+pos[j+1])*step,exp(pos[j+2].toDouble())*step,
                    exp(pos[j+3].toDouble())*step,score,pts))
            }
            offset+=side*side
        }
        val kept=mutableListOf<Box>()
        for(b in boxes.sortedByDescending{it.score}){
            if(kept.none{it.overlaps(b)})kept.add(b)
            if(kept.size==2)break
        }
        return kept
    }
    fun spoofScore(rgb:IntArray,b:Box):Double? {
        val left=b.x-b.w/2;val top=b.y-b.h/2
        if(b.w<64||b.h<72||b.score<.88||left<0||top<0||left+b.w>416||top+b.h>416)return null
        val n=128;val area=n*n
        val input=FloatArray(area*3)
        val means=doubleArrayOf(151.2405,119.595,107.8395)
        val scales=doubleArrayOf(63.0105,56.457,55.0035)
        for(y in 0 until n)for(x in 0 until n){
            val sx=(left+(x+.5)*b.w/n).toInt();val sy=(top+(y+.5)*b.h/n).toInt()
            val pixel=rgb[sy*416+sx]
            for(c in 0..2){
                val channel=(pixel shr (16-c*8)) and 255
                input[c*area+y*n+x]=((channel-means[c])/scales[c]).toFloat()
            }
        }
        val out=run("anti-spoof-mn3",128,input).getValue("output1")
        require(out.size==2&&out.all{it.isFinite()&&it in 0f..1f}&&abs(out[0]+out[1]-1)<.005)
        return out[1].toDouble()
    }
    fun feature(rgb:IntArray,b:Box):DoubleArray? {
        if(b.score<.88||b.w<55||b.h<60)return null
        val p=b.points!!
        if(p[2]-p[0]<19 || abs(p[1]-p[3])>.58*(p[2]-p[0]) || p[4] !in p[0]..p[2])return null
        // Least-squares similarity transform from SFace reference to this face.
        val ref=doubleArrayOf(38.2946,51.6963,73.5318,51.5014,56.0252,71.7366,41.5493,92.3655,70.7299,92.2041)
        fun avg(v:DoubleArray,j:Int)=(0..4).sumOf{v[2*it+j]}/5
        val x=avg(ref,0);val y=avg(ref,1);val u=avg(p,0);val v=avg(p,1)
        var a=0.0;var d=0.0;var norm=0.0
        for(i in 0..8 step 2){
            val rx=ref[i]-x;val ry=ref[i+1]-y
            a+=rx*(p[i]-u)+ry*(p[i+1]-v)
            d+=rx*(p[i+1]-v)-ry*(p[i]-u)
            norm+=rx*rx+ry*ry
        }
        a/=norm;d/=norm
        val area=112*112
        val input=FloatArray(3*area)
        var sum=0.0;var sq=0.0;var count=0
        for(i in 0 until area){
            val dx=i%112-x;val dy=i/112-y
            val sx=(u+a*dx-d*dy).roundToInt();val sy=(v+d*dx+a*dy).roundToInt()
            if(sx !in 0..415||sy !in 0..415)continue
            val px=rgb[sy*416+sx]
            for(j in 0..2) input[i+j*area]=((px shr (16-8*j)) and 255).toFloat()
            val g=input[area+i].toDouble()
            sum+=g;sq+=g*g;count++
        }
        if(count<area*.92||sum/count !in 30.0..230.0||sq/count-(sum/count).pow(2)<150)return null
        val vec=run("family",112,input).getValue("fc1")
        val length=sqrt(vec.sumOf{it.toDouble()*it})
        require(length.isFinite()&&length>0&&vec.size==128)
        return DoubleArray(128){vec[it]/length}
    }
}
