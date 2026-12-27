import test from 'node:test';
import assert from 'node:assert/strict';
import {secondView} from '../packages/core/src/second-view';
const box=(x:number,score=.7)=>({x,y:110,h:60,score});
test('secondary evidence needs two prior strong frames, a current strong match and a weak M proposal',()=>{
  const t=secondView(),strong=[box(40)],weak=[box(41,.33)];
  assert.deepEqual(t.update(strong,weak,[],0,'a'),[]);
  assert.deepEqual(t.update(strong,weak,[],200,'a'),[]);
  assert.deepEqual(t.update(strong,weak,[],400,'a'),[{...weak[0],track:-1,tentative:true}]);
  assert.deepEqual(t.update(strong,weak,strong,600,'a'),[]);
  assert.deepEqual(t.update(strong,[],[],800,'a'),[]);
  assert.deepEqual(t.update([],weak,[],1000,'a'),[]);
  assert.deepEqual(t.update(strong,weak,[],1200,'a'),[]);
  assert.deepEqual(t.update(strong,weak,[],1400,'b'),[]);
});
test('reject secondary ambiguity, duplicate and stale evidence',()=>{
  const t=secondView(),both=[box(34),box(48)],weak=[box(40,.3)];
  for(const at of [0,200,400])assert.deepEqual(t.update(both,weak,[],at,'x'),[]);
  assert.equal(t.update([box(34)],[...weak,...weak],[],600,'x').length,1);
  assert.equal(t.update([box(34)],weak,[],1300,'x').length,0);
});
