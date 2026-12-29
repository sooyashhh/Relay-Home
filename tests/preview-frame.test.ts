import assert from 'node:assert/strict';
import test from 'node:test';
import {matchesAnalysis,previewSignal,previewFrame} from '../scripts/windows/preview-frame';

const image=(seq:number,at:number)=>({seq,at,image:Buffer.of(seq)});
test('a result slower than one decode interval stays bound to its own pixels and timestamp',()=>{
  const a=image(1,1000),b=image(2,1167),c=image(3,1334);
  assert.equal(previewFrame(b,a,1200),a);
  assert.equal(previewFrame(c,a,1500),a);
  assert.equal(previewFrame(c,a,1501),c);
  assert.equal(previewFrame(c,undefined,1420),c);
});
test('preview never goes backwards on newer viewer cursor, clock reset or source change',()=>{
  const a=image(1,1000),b=image(2,1167);
  assert.equal(previewFrame(b,a,1300,2),b);
  assert.equal(previewFrame(b,a,1300,1),a);
  assert.equal(previewFrame(b,a,900),b);
  assert.equal(previewFrame(a,b,1200),a);
});

test('expired analysis is hidden even if the decoder freezes on the very same frame',()=>{
  const a=image(9,1000);
  for(const now of [999,1000,1500,1501]){
    const frame=previewFrame({...a},a,now);
    assert.equal(matchesAnalysis(frame,a,now),now>=1000&&now<=1500);
  }
  assert.equal(matchesAnalysis(a,undefined,1200),false);
  assert.equal(matchesAnalysis({...a},a,1200),false);
});
test('concurrent viewers share one wait, wake on a result or disconnect, and expire without one',async()=>{
  const ready=previewSignal();
  const first=ready.wait();
  assert.equal(ready.wait(),first);
  ready.release();await first;
  const next=ready.wait();
  assert.notEqual(next,first);
  ready.release();await next;
  const started=performance.now();
  await ready.wait();
  assert.ok(performance.now()-started>=165);
  ready.release();
});
