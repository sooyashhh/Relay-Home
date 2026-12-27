import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {compare,reference,replay,type Label} from './caviar-study';
import type {Foot} from '../packages/core/src/gate';

const split=process.argv[2];
assert.ok(split==='development'||split==='evaluation');
const base='.relay-cache/caviar/'+split;
const labels=JSON.parse(readFileSync(base+'.json','utf8')) as Record<string,Label[][]>;
const crop=process.argv[3]==='--center';
const output=base+(crop?'-center':process.argv[3]==='--regression'?'-regression':'');
const detections=JSON.parse(readFileSync(output+'-detections.json','utf8')) as Record<string,Foot[][]>;
assert.deepEqual(Object.keys(labels),Object.keys(detections));
assert.equal(Object.keys(labels).length,4);
const rows=['split,scene,direction,input,samples,reference_ms,observed_ms,matched,missed,extra,delay_ms'];
for(const input of crop?['center']:['annotated','cpu']){
  let tp=0,fp=0,fn=0;
  const delays:number[]=[];
  for(const [scene,frames] of Object.entries(labels)){
    assert.ok(scene.endsWith(split==='development'?'1front':'2front'));
    const points=input!=='annotated'?detections[scene]:frames.filter((_,i)=>i%5===0)
      .map(people=>people.map(({x,y,height})=>({x,y,height,confidence:1})));
    assert.equal(points.length,Math.ceil(frames.length/5));
    for(const direction of ['right','left'] as const){
      const truth=reference(frames,direction),found=replay(points,direction);
      const score=compare(truth,found);
      tp+=score.matched;fp+=score.extra;fn+=score.missed;delays.push(...score.delays);
      rows.push([split,scene,direction,input,points.length,truth.join('|'),found.join('|'),
        score.matched,score.missed,score.extra,score.delays.join('|')].join(','));
    }
  }
  delays.sort((a,b)=>a-b);
  const quantile=(p:number)=>delays[Math.ceil(p*delays.length)-1]??null;
  console.log(split,input,{tp,fp,fn,median:quantile(.5),p95:quantile(.95)});
}
writeFileSync(output+'-events.csv',rows.join('\n')+'\n');
