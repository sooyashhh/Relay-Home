import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {personTracks} from '../packages/core/src/person-tracks';
import {secondView} from '../packages/core/src/second-view';
import {feet,trackingFeet,cameraGateTracker,fullHeightGate} from '../packages/core/src/gate';
import {reference,matchTimes,type Label} from './caviar-study';
import type {Box} from './windows/models';

const root='.relay-cache/site28/pp/';
const rows=['scene,direction,method,reference_ms,live_ms,tp,fp,fn,close,close_hits'];
for(const scene of ['pp157','pp195','pp196','pp222']){
  const labels:Label[][]=JSON.parse(readFileSync(root+scene+'.json','utf8')).truth;
  const frames:{nano:Box[];support:Box[];m:Box[];mSupport:Box[]}[]=JSON.parse(readFileSync(root+scene+'.frames','utf8'));
  assert.equal(labels.length,frames.length);
  for(const name of ['nano','m'] as const){
    const primary=personTracks(),secondary=secondView();
    const tracks=frames.map((frame,i)=>{
      const support=name==='nano'?frame.support:frame.mSupport;
      const baseline=primary.update(frame[name],support,200*i,name);
      const extra=name==='nano'?[]:secondary.update(frame.nano,support,baseline,200*i,name);
      const next=[...baseline,...extra];
      assert.ok(next.length<=12);
      assert.equal(new Set(next.map(b=>b.track)).size,next.length);
      return next;
    });
    writeFileSync(root+scene+'-'+name+'.tracks',JSON.stringify(tracks));
    for(const direction of ['left','right'] as const){
      const truth=reference(labels,direction,5);
      const tick=cameraGateTracker(fullHeightGate(direction==='right'));
      const obs=frames.flatMap((frame,i)=>{
        const p=feet(frame[name],416,234,true);
        return tick(name==='m'?p:trackingFeet(p,frame.support,416,234),i*200,name==='m'?'wide':'nano').map(()=>i*200);
      });
      const hits=matchTimes(truth,obs),tp=hits.filter(v=>v>=0).length;
      const close=truth.map((t,i)=>truth.some((u,j)=>i!==j&&Math.abs(t-u)<=1200));
      rows.push([scene,direction,name,truth.join('|'),obs.join('|'),tp,obs.length-tp,truth.length-tp,
        close.filter(Boolean).length,hits.filter((h,i)=>h>=0&&close[i]).length].join(','));
    }
  }
}
writeFileSync(root+'low-light-events.csv',rows.join('\n')+'\n');
