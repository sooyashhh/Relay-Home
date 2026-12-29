import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drill,replaySmoke} from '../apps/web/home/alert-study';
import {checkReceipts,comparisons,evaluate} from '../scripts/alert-checks';

const read=(name:string)=>JSON.parse(readFileSync('evidence/rehearsal20/'+name+'.json','utf8'));
test('examiner smoke drill projects only the linked test readings and receipt times',()=>{
  const data=read('replay'),{records}=read('reconnect');
  checkReceipts(records,data);
  const {firstChangeSeq,detectedSeq,detectionDelayMs}=records[0];
  const original=replaySmoke(56);
  assert.equal(drill.firstChangeSeq,firstChangeSeq);
  assert.equal(original.original,true);
  assert.equal(original.delayMs,detectionDelayMs);
  const samples=data.samples.slice(firstChangeSeq-1,detectedSeq);
  for(const [i,s] of original.samples.entries()){
    const {seq,smokeIndex,simMs}=samples[i];
    assert.deepEqual(s,{seq,smokeIndex});
    assert.equal(simMs-samples[0].simMs,i*drill.intervalMs);
  }
  assert.equal(original.samples.length,samples.length);
  assert.deepEqual(original.receipts.map(r=>r.ms),records.map((r:{roundTripMs:number})=>Math.round(r.roundTripMs)));
  assert.deepEqual(records.map((r:{display:string})=>r.display),['Android app','Web dashboard']);
});

test('a changed or missing sample cannot inherit any receipt, even at the threshold',()=>{
  for(const last of [44,null,45,55]){
    const replay=replaySmoke(last);
    const {changed}=comparisons(read('replay'),last);
    assert.equal(replay.delayMs!==null,evaluate(changed).length===1);
    assert.equal(replay.original,false);
    assert.deepEqual(replay.receipts,[]);
  }
});
