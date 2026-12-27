// Source-time diagnostic only. Live RTSP replays do not expose source-frame timestamps.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {personBoxes,proposals} from './windows/models';
import {gateTracker,feet,trackingFeet} from '../packages/core/src/gate';
import {reference,matchTimes,type Label} from './caviar-study';

const folder=resolve('.relay-cache/crowd')+'/';
const clip='OneShopOneWait1front';
const digest=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const labels=JSON.parse(readFileSync(folder+'crowd-dev.json','utf8'))[clip] as Label[][];
const output=['channel,sha256,source_fps,start_frame,samples,multi_box_samples,truth_ms,observed_ms,tp,fp,fn,close_hits,close_labels'];
const truth=reference(labels.slice(300,950),'right');
const first=truth.map((t,i)=>truth.some((other,j)=>i!==j&&Math.abs(other-t)<=1200));
assert.deepEqual(truth,[6960,7840,17680]);
assert.ok(readFileSync('evidence/entry/crowd-inputs.sha256','utf8').includes(digest(folder+clip+'.mpg')+'  '+clip+'.mpg'));
assert.equal(digest('apps/vision/person.onnx'),'c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d');

async function run(channel:string,sourceFps:number,offset:number){
  const file=folder+channel+'.mp4';
  const decoder=spawn(folder+'tools/decoder/ffmpeg.exe',['-v','error','-nostdin','-i',file,'-an','-vf',
    'trim=start_frame='+offset+',setpts=PTS-STARTPTS,fps=6,scale=416:416:force_original_aspect_ratio=decrease',
    '-pix_fmt','rgba','-f','rawvideo','pipe:1'],{windowsHide:true,stdio:['ignore','pipe','inherit']});
  const done=once(decoder,'close');
  const track=gateTracker({a:{x:.5,y:0},b:{x:.5,y:1},area:[{x:.5,y:0},{x:1,y:0},{x:1,y:1},{x:.5,y:1}]});
  const frame=Buffer.alloc(416*416*4,114),size=416*312*4;
  const reported:number[]=[];
  let count=0,groups=0,used=0;
  try{
    for await(const chunk of decoder.stdout){
      for(let i=0;i<chunk.length;){
        const n=Math.min(size-used,chunk.length-i);
        chunk.copy(frame,used,i,i+n);i+=n;used+=n;
        if(used<size)continue;
        const {bodies,support}=personBoxes(await proposals(frame,false));
        if(bodies.length>1)groups++;
        const now=1000*(offset/sourceFps+count/6);
        const points=trackingFeet(feet(bodies,416,312,true),support,416,312);
        reported.push(...track(points,now).map(()=>Math.round(now)));
        used=0;count++;
      }
    }
    assert.equal((await done)[0],0);
    assert.equal(used,0);
    assert.equal(count,Math.round((26-offset/sourceFps)*6));
    const matches=matchTimes(truth,reported),tp=matches.filter(i=>i>=0).length;
    const close=matches.filter((j,i)=>first[i]&&j>=0).length;
    output.push([channel,digest(file),sourceFps,offset,count,groups,truth.join('|'),reported.join('|'),
      tp,reported.length-tp,truth.length-tp,close,first.filter(Boolean).length].join(','));
    console.log(channel,'start frame',offset,'TP',tp,'FP',reported.length-tp,'FN',truth.length-tp,'close',close);
  }finally{if(decoder.exitCode===null)decoder.kill();}
}

async function study(){
  // Cover each whole input-frame offset within the first 1/6 s of the excerpt.
  for(const [name,fps] of [['entrance',15],['dim',10]] as const){
    for(let offset=0;offset<fps/6;offset++)await run(name,fps,offset);
  }
  writeFileSync(folder+'cctv-codec.csv',output.join('\n')+'\n');
}
study().catch(err=>{console.error(err);process.exitCode=1;});
