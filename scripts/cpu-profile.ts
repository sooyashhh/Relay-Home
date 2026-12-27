// Inference-only paired CPU measurements. A fixed recorded input, no camera.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {InferenceSession,Tensor} from 'onnxruntime-node';
import assert from 'node:assert/strict';
import {decodeProposals,personBoxes} from './windows/models';
import {setTimeout as wait} from 'node:timers/promises';

async function run(){
  const file='.relay-cache/site28/pp/uid_vid_00169.mp4';
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),'c43ce30dc4325c985b5bdd9c89535b5a7cdc0c9f02003e3fde6a8d5b63e72416');
  const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-an','-vf','fps=5,scale=416:234',
    '-frames:v','60','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:24e6,windowsHide:true});
  const area=416*416,len=416*234;
  assert.equal(pixels.length,60*len*3);
  const frames=Array.from({length:60},(_,j)=>{
    const data=new Float32Array(3*area).fill(114);
    for(let i=0;i<len;i++)for(let c=0;c<3;c++)data[c*area+i]=pixels[3*(j*len+i)+2-c];
    return new Tensor('float32',data,[1,3,416,416]);
  });
  const baseline:number[][]=[];
  for(const threads of [2,1,1,2]){
    const session=await InferenceSession.create('apps/vision/person.onnx',{
      executionProviders:['cpu'],intraOpNumThreads:threads,interOpNumThreads:1});
    const times:number[]=[];
    const start=process.cpuUsage();
    let maxDifference=0;
    for(const [i,input] of frames.entries()){
      const t=performance.now();
      const {output}=await session.run({[session.inputNames[0]]:input});
      times.push(performance.now()-t);
      const {bodies,support}=personBoxes(decodeProposals({output:output.data as Float32Array},416,false));
      output.dispose();
      const values=[...bodies,...support].flatMap(b=>[b.x,b.y,b.w,b.h,b.score]);
      baseline[i]??=values;
      assert.equal(values.length,baseline[i].length);
      for(const [k,v] of values.entries())maxDifference=Math.max(maxDifference,Math.abs(v-baseline[i][k]));
      await wait(Math.max(0,165-(performance.now()-t)));
    }
    const cpu=process.cpuUsage(start);
    console.log({threads,cpuMs:(cpu.user+cpu.system)/1000,p95Ms:times.sort((a,b)=>a-b)[56],maxDifference});
    await session.release();
  }
  for(const t of frames)t.dispose();
}
run().catch(e=>{console.error(e);process.exitCode=1;});
