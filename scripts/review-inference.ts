import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {widePerson,wideInput} from './windows/wide-person';
import {proposals,personBoxes,personProvider} from './windows/models';
import type {Box} from './windows/models';

const root='.relay-cache/review/';
const device=Number(process.argv[2]);
assert.ok(Number.isInteger(device)&&device>=0&&device<32);
const models=[widePerson(root,'s',device),widePerson(root,'m',device)];
const timings:number[][]=[[],[]];
let confirmed=false;
export type Frame={nano:ReturnType<typeof personBoxes>;s:Box[];m:Box[]};

async function infer(file:string,total:number,cached:Box[][]|undefined){
  const decoder=spawn('ffmpeg',['-nostdin','-v','error','-i',file,'-an','-vf',
    'select=not(mod(n\\,5)),scale=416:312','-fps_mode','passthrough','-pix_fmt','rgba','-f','rawvideo','pipe:1'],
  {windowsHide:true,stdio:['ignore','pipe','inherit']});
  const done=once(decoder,'close');
  const raw=Buffer.alloc(416*416*4,114),size=416*312*4;
  const frames:Frame[]=[];
  let used=0,decoded=0;
  try{
    for await(const chunk of decoder.stdout){
      for(let i=0;i<chunk.length;){
        const count=Math.min(size-used,chunk.length-i);
        chunk.copy(raw,used,i,i+count);i+=count;used+=count;
        if(used!==size)continue;
        used=0;decoded++;
        if(frames.length*5>=total)continue;
        const input=wideInput(raw),groups:Box[][]=[];
        try{
          for(const [j,m] of models.entries()){
            const start=performance.now();
            groups.push((await m.infer(input)).bodies);
            timings[j].push(performance.now()-start);
            assert.equal(m.status.provider,'dml','Did not execute requested GPU path');
          }
        }finally{input.dispose();}
        if(!confirmed){
          const list=execFileSync('nvidia-smi',['--query-compute-apps=pid,gpu_name','--format=csv,noheader'],{encoding:'utf8'});
          assert.ok(list.split('\n').some(s=>s.startsWith(process.pid+',')&&s.includes('RTX 4050')));
          confirmed=true;
          console.log('Current process confirmed on NVIDIA RTX 4050');
        }
        const nano=personBoxes(cached?cached[frames.length]:await proposals(raw,false));
        assert.equal(personProvider().provider,'cpu');
        frames.push({nano,s:groups[0],m:groups[1]});
      }
    }
    assert.equal((await done)[0],0);
    assert.equal(used,0);
    assert.ok(decoded===Math.ceil(total/5)||decoded===Math.ceil((total+1)/5));
    assert.equal(frames.length,Math.ceil(total/5));
    if(cached)assert.equal(cached.length,frames.length);
    return frames;
  }finally{if(decoder.exitCode===null)decoder.kill();}
}

async function main(){
  for(const split of ['development','evaluation','crowd-dev','crowd-test','crowd-lobby','crowd-fresh','grenoble','lisbon']){
    const fresh=['grenoble','lisbon'].includes(split);
    const dataset=fresh?'review':split==='crowd-fresh'?'detector':split==='crowd-lobby'?'lobby':split.startsWith('crowd-')?'crowd':'caviar';
    const folder=fresh?root:dataset==='detector'?'.relay-cache/detector-check/':dataset==='caviar'?'.relay-cache/caviar/':'.relay-cache/crowd/';
    const labels=JSON.parse(readFileSync(folder+split+'.json','utf8')) as Record<string,unknown[]>;
    const cache=fresh?undefined:JSON.parse(readFileSync('.relay-cache/detector-check/'+split+'-nano-detections.json','utf8'));
    const manifest=readFileSync('evidence/entry/'+dataset+'-inputs.sha256','utf8').split(/\r?\n/);
    for(const [scene,truth] of Object.entries(labels)){
      assert.match(scene,/^[A-Za-z_0-9]+$/);
      const file=folder+scene+'.mpg';
      assert.ok(manifest.includes(createHash('sha256').update(readFileSync(file)).digest('hex')+'  '+scene+'.mpg'));
      const frames=await infer(file,truth.length,cache?.[scene]);
      writeFileSync(root+scene+'.frames',JSON.stringify(frames));
      console.log(split,scene,frames.length);
    }
  }
  for(const [i,values] of timings.entries()){
    const cold=values.shift();
    values.sort((a,b)=>a-b);
    console.log(i?'M':'S',{cold,p50:values[Math.floor(values.length*.5)],p95:values[Math.floor(values.length*.95)]});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>Promise.all(models.map(m=>m.close())));
