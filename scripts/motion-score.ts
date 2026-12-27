// Same source-time reference indices for the original and scale-aware paths.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {feet,trackingFeet,gateTracker} from '../packages/core/src/gate';
import {reference,matchTimes,type Label,type Direction} from './caviar-study';
import type {Box} from './windows/models';

const root='.relay-cache/night-review/';
const rows=['scene,direction,method,reference_ms,original_ms,bounded_ms,tp,fp,fn,bounded_tp,bounded_fp,bounded_fn,close,close_original,close_bounded,lost,gained'];
type Frame={nano:Box[];m:Box[];support:Box[]};
const read=(file:string)=>readFileSync(file,'utf8').trim();
const prior=new Map<string,string[]>();
for(const name of ['review-crossings','night-events']){
  for(const line of read('evidence/entry/'+name+'.csv').split(/\r?\n/).slice(1)){
    const row=line.split(',').slice(name==='review-crossings'?1:0);
    if(row[2]!=='m'&&row[2]!=='nano')continue;
    const key=row.slice(0,3).join('/');
    assert.ok(!prior.has(key));
    prior.set(key,row);
  }
}
assert.equal(prior.size,164);
const scenes=new Set([...prior.keys()].map(k=>k.split('/')[0]));
assert.equal(scenes.size,41);
const methods=['nano','m'] as const;
const inputs=new Set([...scenes,'MOT20-01','MOT20-03']);
const summaries:Record<string,number[]>={};
for(const scene of inputs){
  const mot=scene.startsWith('MOT'),fresh=scene.startsWith('MOT20-');
  const frames:Frame[]=mot?JSON.parse(read(root+scene+'.frames')):
    JSON.parse(read('.relay-cache/review/'+scene+'.frames')).map((f:{nano:{bodies:Box[];support:Box[]};m:Box[]})=>
      ({nano:f.nano.bodies,support:f.nano.support,m:f.m}));
  const h=mot&&scene!=='MOT20-03'?234:312;
  const labels:Label[][]=fresh?JSON.parse(read(root+scene+'.json')):[];
  if(fresh)assert.equal(frames.length,Math.ceil(labels.length/5));
  function compare(direction:Direction,method:'nano'|'m'){
    const known=prior.get([scene,direction,method].join('/'));
    const truth=fresh?reference(labels,direction):known?.[3]?known[3].split('|').map(Number):[];
    const right=direction==='right',edge=right?1:0;
    const gate={a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
      area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]};
    const close=truth.map((t,i)=>truth.some((u,j)=>i!==j&&Math.abs(t-u)<=1200));
    const [base,candidate]=[undefined,416/h].map(aspect=>{
      const tick=gateTracker(gate,12,aspect);
      const obs=frames.flatMap((frame,i)=>{
        const p=feet(frame[method],416,h,true);
        return tick(method==='m'?p:trackingFeet(p,frame.support,416,h),200*i,method==='m'?'wide':'nano').map(()=>200*i);
      });
      const hits=matchTimes(truth,obs),tp=hits.filter(v=>v>=0).length;
      return {obs:obs.join('|'),hits,tp,fp:obs.length-tp,fn:truth.length-tp,close:hits.filter((v,i)=>v>=0&&close[i]).length};
    });
    if(!fresh)assert.equal(base.obs,known![4],scene+' baseline drift');
    const lost=base.hits.filter((v,i)=>v>=0&&candidate.hits[i]<0).length;
    const gained=candidate.tp-base.tp+lost;
    const stats=[base.tp,base.fp,base.fn,candidate.tp,candidate.fp,candidate.fn,
      close.filter(Boolean).length,base.close,candidate.close,lost,gained];
    rows.push([scene,direction,method,truth.join('|'),base.obs,candidate.obs,...stats].join(','));
    const group=(mot?scene:'CAVIAR')+' '+method;
    summaries[group]??=stats.map(()=>0);
    stats.forEach((n,i)=>summaries[group][i]+=n);
    if(lost||candidate.fp>base.fp)console.log('Regression',scene,direction,method,lost,candidate.fp-base.fp);
  }
  for(const method of methods)for(const direction of ['left','right'] as const)compare(direction,method);
}
assert.equal(rows.length,173);
for(const [key,stats] of Object.entries(summaries))console.log(key,stats.join(' '));
writeFileSync(root+'motion-events.csv',rows.join('\n')+'\n');
