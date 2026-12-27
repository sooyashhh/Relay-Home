import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {detect,proposals,personBoxes,type Box} from './windows/models';
import {feet,trackingFeet,type Foot} from '../packages/core/src/gate';

const crowd=process.argv[2]?.startsWith('crowd-');
const dataset=process.argv[2]==='crowd-lobby'?'lobby':crowd?'crowd':'caviar';
const root=crowd?'.relay-cache/crowd/':'.relay-cache/caviar/';
const crop=process.argv[3]==='--center';
const regression=process.argv[3]==='--regression';
// The elementary MPEG streams have irregular container timestamps.
// Sample by decoded frame index at 5 Hz against the 25 Hz annotation clock.
async function infer(name:string,total:number){
  const source=readFileSync(root+name+'.mpg');
  const sha=createHash('sha256').update(source).digest('hex');
  assert.ok(readFileSync('evidence/entry/'+dataset+'-inputs.sha256','utf8').split(/\r?\n/).includes(sha+'  '+name+'.mpg'));
  const decoder=spawn('ffmpeg',['-nostdin','-v','error','-i',root+name+'.mpg','-an','-vf',
    'select=not(mod(n\\,5)),'+(crop?'crop=192:144:96:72,':'')+'scale=416:312',
    '-fps_mode','passthrough','-pix_fmt','rgba','-f','rawvideo','pipe:1'],
  {windowsHide:true,stdio:['ignore','pipe','inherit']});
  const done=once(decoder,'close');
  const frame=Buffer.alloc(416*416*4,114),size=416*312*4;
  const frames:Foot[][]=[];
  const boxes:Box[][]=[];
  let used=0;
  try{
    for await(const chunk of decoder.stdout){
      for(let i=0;i<chunk.length;){
        const count=Math.min(size-used,chunk.length-i);
        chunk.copy(frame,used,i,i+count);i+=count;used+=count;
        if(used!==size)continue;
        if(crowd){boxes.push(await proposals(frame,false));used=0;continue;}
        if(regression){
          const {bodies,support}=personBoxes(await proposals(frame,false));
          frames.push(trackingFeet(feet(bodies,416,312,true),support,416,312));
          used=0;continue;
        }
        const sample=feet(await detect(frame,false),416,312,true);
        frames.push(crop?sample.map(p=>({...p,x:.25+.5*p.x,y:.25+.5*p.y,height:p.height!*.5})):sample);
        used=0;
      }
    }
    assert.equal((await done)[0],0);
    assert.equal(used,0);
    const data=crowd?boxes:frames;
    assert.equal(data.length,Math.ceil(total/5),name+' sampled frame count');
    console.log(name,data.length,'CPU samples');
    return data;
  }finally{if(decoder.exitCode===null)decoder.kill();}
}
async function run(){
  const split=process.argv[2];
  assert.ok(['development','evaluation','crowd-dev','crowd-test','crowd-lobby'].includes(split));
  assert.ok(!crowd||!crop);
  const scenes=JSON.parse(readFileSync(root+split+'.json','utf8')) as Record<string,unknown[]>;
  const result:Record<string,Foot[][]|Box[][]>={};
  for(const [name,labels] of Object.entries(scenes)){
    assert.match(name,/^(?:[a-zA-Z]+[123](front|cor)|Meet_[a-zA-Z0-9_]+)$/);
    result[name]=await infer(name,labels.length);
  }
  writeFileSync(root+split+(crop?'-center':regression?'-regression':'')+'-detections.json',JSON.stringify(result));
}
run().catch(e=>{console.error(e);process.exitCode=1;});
