import test from 'node:test';
import assert from 'node:assert/strict';
import {reference,compare,replay} from '../scripts/caviar-study';

const label=(x:number,id=0)=>({x,y:.75,height:.36,id});
test('reference rejects jitter, partial views, replacements and missing annotations',()=>{
  const scenes=[[[label(.49)],[label(.62)]],[[label(.22)],[],[label(.62)]],
    [[label(.25)],[label(.65,1)]],[[label(.34)],[label(.53)],[label(.45)]]];
  for(const frames of scenes)assert.deepEqual(reference(frames,'right'),[]);
  const both=[.2,.52,.48,.54,.62,.48,.32,.65].map(x=>[label(x),label(1-x,1)]);
  assert.deepEqual(reference(both,'right'),[120,200,280]);
  assert.deepEqual(reference(both,'left'),[120,200,280]);
});
test('one-to-one timing matches handle crowding, boundaries, duplicates and silence',()=>{
  assert.deepEqual(compare([0,800],[500,1900]),{matched:2,missed:0,extra:0,delays:[500,1100]});
  assert.deepEqual(compare([1000,3000],[600,4600,4600]),{matched:2,missed:0,extra:1,delays:[-400,1600]});
  assert.equal(compare([1000],[599,2601]).matched,0);
  assert.equal(compare([],[500]).extra,1);
  assert.equal(compare([1000],[]).missed,1);
});
test('mirrored gates use independent tracker state and source timestamps',()=>{
  const points=[.2,.28,.38,.49,.58,.66,.74].map(x=>[{...label(x),confidence:.92}]);
  assert.deepEqual(replay(points,'right'),[1200]);
  assert.deepEqual(replay(points,'left'),[]);
  assert.deepEqual(replay(points.reverse(),'left'),[1200]);
});
