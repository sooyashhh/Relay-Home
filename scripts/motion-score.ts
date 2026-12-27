// Same source-time reference indices for the original and scale-aware paths.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {feet,trackingFeet,cameraGateTracker,gateTracker} from '../packages/core/src/gate';
import {reference,matchTimes,type Label,type Direction} from './caviar-study';
import type {Box} from './windows/models';

const root='.relay-cache/night-review/';
const tracks=process.argv.includes('--tracks');
const boundary=tracks||process.argv.includes('--personpath'),ppRoot='.relay-cache/site28/pp/';
const rows=['scene,direction,method,reference_ms,original_ms,bounded_ms,tp,fp,fn,bounded_tp,bounded_fp,bounded_fn,close,close_original,close_bounded,lost,gained'
  .replaceAll('bounded',boundary?'edge':'bounded')];
type Frame={nano:Box[];m:Box[];support:Box[]};
const read=(file:string)=>readFileSync(file,'utf8').trim();
const prior=new Map<string,string[]>();
for(const name of tracks?['personpath-events']:boundary?['motion-events']:['review-crossings','night-events']){
  for(const line of read('evidence/entry/'+name+'.csv').split(/\r?\n/).slice(1)){
    const row=line.split(',').slice(name==='review-crossings'?1:0);
    if(row[2]!=='m'&&row[2]!=='nano')continue;
    const key=row.slice(0,3).join('/');
    assert.ok(!prior.has(key));
    if(tracks&&row[2]==='nano')row[4]=row[5];
    prior.set(key,row);
  }
}
assert.equal(prior.size,tracks?188:boundary?172:164);
const scenes=new Set([...prior.keys()].map(k=>k.split('/')[0]));
assert.equal(scenes.size,tracks?47:boundary?43:41);
const methods=['nano','m'] as const;
const inputs=new Set([...scenes,...(tracks?['pp169','pp170','pp173']:boundary?['pp63','pp158','pp163','pp205']:['MOT20-01','MOT20-03'])]);
const guarded=['scene,direction,method,reference_ms,live_ms,tp,fp,fn,close,close_hits'];
const summaries:Record<string,number[]>={};
for(const scene of inputs){
  const mot=scene.startsWith('MOT'),pp=scene.startsWith('pp'),fresh=!scenes.has(scene);
  const frames:Frame[]=mot||pp?JSON.parse(read((pp?ppRoot:root)+scene+'.frames')):
    JSON.parse(read('.relay-cache/review/'+scene+'.frames')).map((f:{nano:{bodies:Box[];support:Box[]};m:Box[]})=>
      ({nano:f.nano.bodies,support:f.nano.support,m:f.m}));
  const h=pp||mot&&scene!=='MOT20-03'?234:312;
  const labels:Label[][]=pp?JSON.parse(read(ppRoot+scene+'.json')).truth:fresh?JSON.parse(read(root+scene+'.json')):[];
  if(fresh)assert.equal(frames.length,pp?labels.length:Math.ceil(labels.length/5));
  function compare(direction:Direction,method:'nano'|'m'){
    const known=prior.get([scene,direction,method].join('/'));
    const truth=fresh?reference(labels,direction,pp?5:25):known?.[3]?known[3].split('|').map(Number):[];
    const right=direction==='right',edge=right?1:0;
    const gate={a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
      area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]};
    const close=truth.map((t,i)=>truth.some((u,j)=>i!==j&&Math.abs(t-u)<=1200));
    const [base,candidate,live]=(boundary?['baseline','candidate','live']:['baseline','candidate']).map(version=>{
      const experiment=version==='candidate';
      const tick=version==='live'?cameraGateTracker(gate):gateTracker(gate,12,experiment&&!boundary?416/h:undefined);
      const obs=frames.flatMap((frame,i)=>{
        const p=feet(frame[method],416,h,true);
        const points=method==='m'?p:trackingFeet(p,frame.support,416,h);
        // Research only. Both synthetic polygons reach the lower image boundary.
        if(boundary&&experiment)for(const foot of points)if(foot.y===1)foot.y=1-Number.EPSILON;
        return tick(points,200*i,method==='m'?'wide':'nano').map(()=>200*i);
      });
      const hits=matchTimes(truth,obs),tp=hits.filter(v=>v>=0).length;
      return {obs:obs.join('|'),hits,tp,fp:obs.length-tp,fn:truth.length-tp,close:hits.filter((v,i)=>v>=0&&close[i]).length};
    });
    if(tracks){
      if(!fresh)assert.equal(live.obs,known![4],scene+' '+method+' '+direction+' deployed drift');
      else guarded.push([scene,direction,method,truth.join('|'),live.obs,live.tp,live.fp,live.fn,close.filter(Boolean).length,live.close].join(','));
      return;
    }
    if(boundary){
      assert.equal(live.obs,method==='nano'?candidate.obs:base.obs,scene+' live drift');
      if(method==='nano'){
        assert.ok(base.hits.every((m,j)=>m<0||live.hits[j]>=0),scene+' lost reference');
        assert.ok(live.fp<=base.fp,scene+' extra event');
      }
    }
    if(!fresh)assert.equal(base.obs,known![4],scene+' baseline drift');
    const lost=base.hits.filter((v,i)=>v>=0&&candidate.hits[i]<0).length;
    const gained=candidate.tp-base.tp+lost;
    const stats=[base.tp,base.fp,base.fn,candidate.tp,candidate.fp,candidate.fn,
      close.filter(Boolean).length,base.close,candidate.close,lost,gained];
    rows.push([scene,direction,method,truth.join('|'),base.obs,candidate.obs,...stats].join(','));
    const group=(mot||pp?scene:'CAVIAR')+' '+method;
    summaries[group]??=stats.map(()=>0);
    stats.forEach((n,i)=>summaries[group][i]+=n);
    if(lost||candidate.fp>base.fp)console.log('Regression',scene,direction,method,lost,candidate.fp-base.fp);
  }
  for(const method of methods)for(const direction of ['left','right'] as const)compare(direction,method);
}
if(tracks){
  assert.equal(guarded.length,13);
  writeFileSync(ppRoot+'night-tracks-events.csv',guarded.join('\n')+'\n');
  assert.deepEqual(guarded,read('evidence/entry/night-tracks-events.csv').split(/\r?\n/),'additional crossing drift');
  console.log('All 200 deployed directional timelines match across 50 scenes.');
}else{
assert.equal(rows.length,boundary?189:173);
for(const [key,stats] of Object.entries(summaries))console.log(key,stats.join(' '));
writeFileSync(boundary?ppRoot+'personpath-events.csv':root+'motion-events.csv',rows.join('\n')+'\n');
}
