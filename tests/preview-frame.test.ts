import assert from 'node:assert/strict';
import test from 'node:test';
import {previewFrame} from '../scripts/windows/preview-frame';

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
