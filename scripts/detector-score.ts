// Offline only. Apply exactly the shipped postprocessing and two-path tracker.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {personBoxes,type Box} from './windows/models';
import {feet,trackingFeet} from '../packages/core/src/gate';
import {reference,matchTimes,replay,type Label} from './caviar-study';

const cache='.relay-cache/detector-check/';
const rows=['split,scene,direction,model,samples,reference_ms,observed_ms,tp,fp,fn,close_hits,close_labels'];
const totals=['split,model,frames,seconds_including_decode,tp,fp,fn,close_hits,close_labels,precision,recall'];
const times=JSON.parse(readFileSync(cache+'times.json','utf8'));
const rate=(n:number,d:number)=>d?(100*n/d).toFixed(2):'';
for(const [split,count] of Object.entries({development:4,evaluation:4,'crowd-dev':4,'crowd-test':8,'crowd-lobby':5,'crowd-fresh':6})){
  const folder=split==='crowd-fresh'?cache:split.startsWith('crowd-')?'.relay-cache/crowd/':'.relay-cache/caviar/';
  const labels=JSON.parse(readFileSync(folder+split+'.json','utf8')) as Record<string,Label[][]>;
  assert.equal(Object.keys(labels).length,count);
  for(const model of ['nano','tiny']){
    const key=split+'-'+model;
    const boxes=JSON.parse(readFileSync(cache+key+'-detections.json','utf8')) as Record<string,Box[][]>;
    assert.deepEqual(Object.keys(boxes),Object.keys(labels));
    let tp=0,fp=0,fn=0,hits=0,close=0,samples=0;
    for(const [name,frames] of Object.entries(labels)){
      const points=boxes[name].map(raw=>{
        const {bodies,support}=personBoxes(raw);
        return trackingFeet(feet(bodies,416,312,true),support,416,312);
      });
      assert.equal(points.length,Math.ceil(frames.length/5));
      samples+=points.length;
      for(const direction of ['right','left'] as const){
        const truth=reference(frames,direction),reported=replay(points,direction);
        const matches=matchTimes(truth,reported);
        const adjacent=matches.filter((_,i)=>truth.some((t,j)=>j!==i&&Math.abs(t-truth[i])<=1200));
        const n=matches.filter(x=>x>=0).length,near=adjacent.filter(x=>x>=0).length;
        tp+=n;fp+=reported.length-n;fn+=truth.length-n;hits+=near;close+=adjacent.length;
        rows.push([split,name,direction,model,points.length,truth.join('|'),reported.join('|'),
          n,reported.length-n,truth.length-n,near,adjacent.length].join(','));
      }
    }
    assert.ok(times[key]>0);
    totals.push([split,model,samples,times[key],tp,fp,fn,hits,close,rate(tp,tp+fp),rate(tp,tp+fn)].join(','));
  }
}
writeFileSync(cache+'detector-events.csv',rows.join('\n')+'\n');
writeFileSync(cache+'detector-counts.csv',totals.join('\n')+'\n');
console.log(totals.join('\n'));
