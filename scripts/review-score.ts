import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import type {Frame} from './review-inference';
import {reference,matchTimes,type Label} from './caviar-study';
import {gateTracker,feet,trackingFeet} from '../packages/core/src/gate';
import {recoveryGate} from '../packages/core/src/recovery-gate';

const root='.relay-cache/review/';
const rows=['split,scene,direction,method,reference_ms,observed_ms,tp,fp,fn,close_hits,close_labels'];
let retained=0,gained=0;
for(const split of ['development','evaluation','crowd-dev','crowd-test','crowd-lobby','crowd-fresh','grenoble','lisbon']){
  const folder=split==='crowd-fresh'?'.relay-cache/detector-check/':split.startsWith('crowd-')?
    '.relay-cache/crowd/':['development','evaluation'].includes(split)?'.relay-cache/caviar/':root;
  const source=JSON.parse(readFileSync(folder+split+'.json','utf8')) as Record<string,Label[][]>;
  const total:Record<string,number[]>={};
  for(const [scene,labels] of Object.entries(source)){
    const data=JSON.parse(readFileSync(root+scene+'.frames','utf8')) as Frame[];
    assert.equal(data.length,Math.ceil(labels.length/5));
    for(const direction of ['right','left'] as const){
      const right=direction==='right',edge=right?1:0;
      const g={a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
        area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]};
      const truth=reference(labels,direction);
      let baseline:number[]=[];
      for(const method of ['nano','s','m','combined'] as const){
        const tick=gateTracker(g),rescue=recoveryGate(g);
        const times=data.flatMap(({nano,s,m},i)=>{
          const primary=trackingFeet(feet(nano.bodies,416,312,true),nano.support,416,312);
          const points=method==='s'||method==='m'?feet(method==='s'?s:m,416,312,true):primary;
          const entries=tick(points,i*200,method==='s'||method==='m'?'wide':'nano');
          if(method==='combined')entries.push(...rescue(!!nano.bodies.length,[s,m],416,312,i*200));
          return entries.map(()=>i*200);
        });
        const matched=matchTimes(truth,times);
        if(method==='nano')baseline=matched;
        if(method==='m'){
          for(const [i,j] of baseline.entries()){
            if(j>=0){
              assert.ok(matched[i]>=0,`Lost reference in ${scene} ${direction} ${truth[i]}`);
              retained++;
            }else if(matched[i]>=0)gained++;
          }
        }
        const close=matched.filter((_,i)=>truth.some((t,j)=>i!==j&&Math.abs(truth[i]-t)<=1200));
        const tp=matched.filter(j=>j>=0).length;
        const stats=[tp,times.length-tp,truth.length-tp,close.filter(j=>j>=0).length,close.length];
        rows.push([split,scene,direction,method,truth.join('|'),times.join('|'),...stats].join(','));
        total[method]??=[0,0,0,0,0];
        stats.forEach((n,j)=>total[method][j]+=n);
      }
    }
  }
  console.log(split,JSON.stringify(total));
}
assert.equal(rows.length,1+39*2*4);
console.log({retained,gained});
writeFileSync(root+'review-crossings.csv',rows.join('\n')+'\n');
