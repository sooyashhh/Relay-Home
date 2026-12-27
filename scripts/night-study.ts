import {selectFrames} from './annotated-frames';
// Frozen MOT17 comparison. Never load weights, recordings or labels in the PWA.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {widePerson,wideInput} from './windows/wide-person';
import {proposals,personProvider,personBoxes,type Box} from './windows/models';
import {feet,trackingFeet,gateTracker} from '../packages/core/src/gate';
import {reference,matchTimes,type Label} from './caviar-study';
import {mergeCrops,tileSize,offsets} from './night-tiles';

const low=process.argv.includes('--low-light');
const tracks=low||process.argv.includes('--tracks');
const personpath=tracks||process.argv.includes('--personpath');
const root=personpath?'.relay-cache/site28/pp/':'.relay-cache/night-review/';
const motion=process.argv.includes('--motion');
assert.ok(!(personpath&&motion));
const pairOnly=motion||personpath;
const methods=['nano','m','tiles'] as const;
type Frame={nano:Box[];support:Box[];m:Box[];mSupport?:Box[];tiles:Box[];ms:number[]};
const scenes=low?['pp157','pp195','pp196','pp222']:tracks?['pp169','pp170','pp173']:personpath?['pp63','pp158','pp163','pp205']:motion?['MOT20-01','MOT20-03']:['MOT17-04-DPM','MOT17-09-DPM'];
const rows=['scene,direction,method,reference_ms,observed_ms,tp,fp,fn,close_hits,close_labels,lost_nano,lost_m'];
const speed=['scene,method,samples,first_ms,p50_ms,p95_ms'];
function score(scene:string,data:Frame[],truth:Label[][]){
  assert.equal(data.length,Math.ceil(truth.length/6));
  for(const direction of ['right','left'] as const){
    const expected=reference(truth,direction,30);
    const right=direction==='right',edge=right?1:0;
    const gate={a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
      area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]};
    const results=methods.map(method=>{
      const tracker=gateTracker(gate,method==='tiles'?32:12);
      const observed=data.flatMap((f,i)=>{
        const p=feet(f[method],416,234,true);
        const path=method==='nano'?trackingFeet(p,f.support,416,234):p;
        return tracker(path,i*200,method==='nano'?'nano':'wide').map(()=>i*200);
      });
      return {method,observed,hits:matchTimes(expected,observed)};
    });
    for(const {method,observed,hits} of results){
      const close=hits.filter((_,i)=>expected.some((t,j)=>j!==i&&Math.abs(t-expected[i])<=1200));
      const tp=hits.filter(n=>n>=0).length;
      const lost=results.slice(0,2).map(b=>b.hits.filter((n,i)=>n>=0&&hits[i]<0).length);
      rows.push([scene,direction,method,expected.join('|'),observed.join('|'),tp,observed.length-tp,
        expected.length-tp,close.filter(n=>n>=0).length,close.length,...lost].join(','));
    }
  }
  for(const [j,method] of methods.entries()){
    const v=data.slice(1).map(f=>f.ms[j]).sort((a,b)=>a-b);
    const q=(p:number)=>v[Math.ceil(v.length*p)-1].toFixed(2);
    speed.push([scene,method,data.length,data[0].ms[j].toFixed(2),q(.5),q(.95)].join(','));
  }
}
async function run(){
  const cached=process.argv[2]==='--score';
  const adapter=Number(process.argv[2]);
  assert.ok(cached||Number.isInteger(adapter)&&adapter>=0&&adapter<32);
  assert.equal(createHash('sha256').update(readFileSync('apps/vision/person.onnx')).digest('hex'),
    'c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d');
  execFileSync('python',personpath?['scripts/personpath.py',...(low?['--low-light']:tracks?['--tracks']:[])]:['scripts/review-inputs.py',motion?'--motion':'--night'],
    {windowsHide:true,stdio:'inherit'});
  const model=cached?undefined:widePerson('.relay-cache/review','m',adapter);
  let checked=false;
  try{
    for(const scene of scenes){
      const truth=pairOnly?[]:JSON.parse(readFileSync(root+scene+'.json','utf8')) as Label[][];
      const grid=personpath?JSON.parse(readFileSync(root+scene+'.json','utf8')) as {name:string;indices:number[]}:undefined;
      const height=scene==='MOT20-03'?312:234;
      const total=motion?(scene==='MOT20-03'?2405:429):truth.length;
      const step=motion?5:6;
      const count=grid?.indices.length??Math.ceil(total/step);
      const file=root+scene+'.frames';
      const data:Frame[]=model?[]:JSON.parse(readFileSync(file,'utf8'));
      if(model){
        const select=grid?selectFrames(grid.indices):'not(mod(n\\,'+step+'))';
        const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-i',root+(grid?.name??scene+'-raw.mp4'),'-an',
          '-vf','select='+select+',scale=416:'+height,'-fps_mode','passthrough','-pix_fmt','rgba','-f','rawvideo','pipe:1'],
          {windowsHide:true,maxBuffer:260000000});
        const size=416*height*4,frame=Buffer.alloc(416*416*4,114);
        assert.equal(bytes.length,size*count);
        const detect=async(left=0,width=416)=>{
          const input=wideInput(frame,left,width);
          try{return await model.infer(input);}finally{input.dispose();}
        };
        for(let i=0;i<bytes.length;i+=size){
          bytes.copy(frame,0,i,i+size);
          const start=performance.now(),nano=personBoxes(await proposals(frame,false));
          const gpu=performance.now(),wide=await detect(),m=wide.bodies,full=performance.now();
          const tiles=pairOnly?[]:mergeCrops(m,[(await detect(offsets[0],tileSize)).bodies,(await detect(offsets[1],tileSize)).bodies]);
          const ms=pairOnly?[gpu-start,full-gpu]:[gpu-start,full-gpu,performance.now()-gpu];
          assert.equal(personProvider().provider,'cpu');assert.equal(model.status.provider,'dml');
          if(!checked){
            const procs=execFileSync('nvidia-smi',['--query-compute-apps=pid,gpu_name','--format=csv,noheader'],{encoding:'utf8'});
            assert.ok(procs.split('\n').some(s=>s.startsWith(process.pid+',')&&s.includes('RTX 4050')));
            checked=true;console.log('Confirmed RTX 4050 process');
          }
          data.push({nano:nano.bodies,support:nano.support,m,...(tracks?{mSupport:wide.support}:{}),tiles,ms});
        }
        writeFileSync(file,JSON.stringify(data));
      }
      if(pairOnly){
        assert.equal(data.length,count);
        console.log(scene,data.length,'samples');
      }else score(scene,data,truth);
    }
    if(pairOnly)return;
    for(const [name,lines] of [['events',rows],['latency',speed]] as const){
      writeFileSync(root+'night-'+name+'.csv',lines.join('\n')+'\n');
      console.log(lines.join('\n'));
    }
  }finally{await model?.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
