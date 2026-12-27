import assert from 'node:assert/strict';
import test from 'node:test';
import {personTracks} from '../packages/core/src/person-tracks';
const box=(x:number,score=.8,h=50)=>({x,y:90,h,score});
test('weak observations cannot start, establish, extend or fabricate a track',()=>{
  const {update}=personTracks();
  const weak=[box(40,.34)];
  assert.deepEqual(update([],weak,0,'n'),[]);
  const first=update([box(40)],[],200,'n')[0];
  assert.deepEqual(update([],weak,400,'n'),[]);
  assert.equal(update([box(40)],[],600,'n')[0].track,first.track);
  assert.deepEqual(update([],[],800,'n'),[]);
  assert.deepEqual(update([],weak,1000,'n'),[{...weak[0],track:first.track,tentative:true}]);
  assert.deepEqual(update([],weak,1201,'n'),[]);
});
test('two adjacent walkers stay distinct through reversed score order and one fading box',()=>{
  const {update}=personTracks();
  const a=update([box(12),box(44)],[],0,'n');
  const b=update([box(48),box(16)],[],200,'n');
  assert.deepEqual(b.map(p=>p.track),[a[1].track,a[0].track]);
  const c=update([box(52)],[box(20,.39),box(21,.22)],400,'n');
  assert.deepEqual(c.map(p=>[p.track,p.tentative]),[[a[1].track,false],[a[0].track,true]]);
  const d=update([box(56),box(24)],[],600,'n');
  assert.deepEqual(d.map(p=>p.track),b.map(p=>p.track));
});
test('crossing trajectories preserve velocity and reject ambiguous weak matches',()=>{
  const {update}=personTracks();
  const first=update([box(10),box(70)],[],0,'m');
  update([box(25),box(55)],[],200,'m');
  assert.deepEqual(update([],[box(40,.42)],400,'m'),[]);
  const after=update([box(25),box(55)],[],600,'m');
  assert.deepEqual(after.map(p=>p.track),[first[1].track,first[0].track]);
});
test('no cross-session, provider, stale, duplicate, size-jump or missing-frame carryover',()=>{
  const {update,clear}=personTracks();
  const weak=[box(10,.4)];
  update([box(10)],[],0,'a');update([box(10)],[],150,'a');
  assert.deepEqual(update([],[box(10,.3,15)],300,'a'),[]);
  assert.deepEqual(update([],weak,300,'a'),[]);
  assert.deepEqual(update([],weak,200,'a'),[]);
  assert.deepEqual(update([],weak,400,'b'),[]);
  update([box(10)],[],500,'b');update([box(10)],[],650,'b');
  clear();assert.deepEqual(update([],weak,700,'b'),[]);
});
test('at capacity strong observations retain their original order',()=>{
  const {update}=personTracks();
  const boxes=Array.from({length:12},(_,i)=>box(15*i));
  for(const t of [0,200,400]){
    const result=update(boxes,[box(55,.39)],t,'n');
    assert.deepEqual(result.map(p=>p.x),boxes.map(b=>b.x));
    assert.equal(new Set(result.map(p=>p.track)).size,12);
  }
});
