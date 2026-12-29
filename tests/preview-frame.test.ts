import assert from 'node:assert/strict';
import test from 'node:test';
import {matchesAnalysis,preferIncoming,previewSignal,previewFrame} from '../scripts/windows/preview-frame';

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

test('a pending analysis can prevent an apparently healthy overlay expiring in transit',()=>{
  const old=image(7,1000),next=image(9,1334),requested=1440;
  const selected=previewFrame(next,old,requested);
  assert.equal(matchesAnalysis(selected,old,requested),true);
  assert.equal(matchesAnalysis(selected,old,requested+80),false);
  assert.equal(preferIncoming(next,old,requested),true);
  const result=previewFrame(next,next,requested+60);
  assert.equal(matchesAnalysis(result,next,requested+60+80),true);
  assert.equal(matchesAnalysis(result,next,1835),false);
});
test('wait only for a usable newer decode and preserve the reader cursor',()=>{
  const a=image(5,1000),b=image(6,1167);
  assert.equal(preferIncoming(b,a,1320),false);
  assert.equal(preferIncoming(b,a,1321),true);
  assert.equal(preferIncoming(b,a,1200,6),true);
  assert.equal(preferIncoming(b,a,1200,7),false);
  assert.equal(preferIncoming(b,undefined,1200),true);
  assert.equal(preferIncoming(b,b,1600),false);
  assert.equal(preferIncoming(b,a,1668),false);
  assert.equal(preferIncoming(b,a,100),false);
});
