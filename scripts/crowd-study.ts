import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {suppressBoxes,personBoxes,type Box} from './windows/models';
import {feet,trackingFeet} from '../packages/core/src/gate';
import {reference,matchTimes,replay,type Label} from './caviar-study';

const split=process.argv[2];
assert.ok(['crowd-dev','crowd-test','crowd-lobby'].includes(split));
const base='.relay-cache/crowd/'+split;
const labels=JSON.parse(readFileSync(base+'.json','utf8')) as Record<string,Label[][]>;
const proposals=JSON.parse(readFileSync(base+'-detections.json','utf8')) as Record<string,Box[][]>;
assert.deepEqual(Object.keys(labels),Object.keys(proposals));
assert.equal(Object.keys(labels).length,split==='crowd-dev'?4:split==='crowd-test'?8:5);
const rows=['scene,direction,method,truth_ms,observed_ms,matches,misses,extra,close_matches,close_misses'];
for(const method of ['baseline','candidate']){
  let tp=0,fp=0,fn=0,close=0,closeMiss=0;
  for(const [scene,frames] of Object.entries(labels)){
    const data=proposals[scene].map(raw=>{
      if(method==='baseline')return feet(suppressBoxes(raw.filter(b=>b.score>=.48),false),416,312,true);
      const {bodies,support}=personBoxes(raw);
      return trackingFeet(feet(bodies,416,312,true),support,416,312);
    });
    assert.equal(data.length,Math.ceil(frames.length/5));
    for(const direction of ['right','left'] as const){
      const truth=reference(frames,direction),found=replay(data,direction);
      const matches=matchTimes(truth,found);
      const near=matches.filter((_,i)=>truth.some((t,j)=>j!==i&&Math.abs(t-truth[i])<=1200));
      const n=matches.filter(j=>j>=0).length,c=near.filter(j=>j>=0).length;
      tp+=n;fn+=truth.length-n;fp+=found.length-n;close+=c;closeMiss+=near.length-c;
      rows.push([scene,direction,method,truth.join('|'),found.join('|'),n,truth.length-n,found.length-n,c,near.length-c].join(','));
    }
  }
  console.log(split,method,{tp,fp,fn,close,closeMiss});
}
writeFileSync(base+'-events.csv',rows.join('\n')+'\n');
