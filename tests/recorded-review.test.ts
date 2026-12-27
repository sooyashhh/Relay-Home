import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fullHeightGate} from '../packages/core/src/gate';
import {parseRecording,analyzeRecording,scoreEntries} from '../packages/core/src/recorded-review';

const record={format:'relay-local-nano-1',width:416,height:234,bytes:100,hashes:['f'.repeat(64)],
  frames:[.24,.28,.35,.41,.44,.53,.56,.61,.66].map(x=>[[x*416,90,90,.85]])};
test('local replay keeps source gate direction and ignores weak-only movement',()=>{
  const clip=parseRecording(record);
  const result=analyzeRecording(clip,fullHeightGate());
  assert.equal(result.events.length,1);
  assert.equal(analyzeRecording(clip,fullHeightGate(false)).events.length,0);
  assert.equal(analyzeRecording({...clip,frames:clip.frames.map(r=>r.map(([x,y,h])=>[x,y,h,.29]))},fullHeightGate()).events.length,0);
});
test('malformed sidecars cannot drive a replay',()=>{
  for(const patch of [{frames:[]},{frames:[Array(13).fill([2,5,9,.8])]},{width:112},{bytes:0},{hashes:['no']},
    {frames:[[[0,1,2,Infinity]]]},{frames:[[[0,1,2,.14]]]},{frames:Array(9001).fill([])}])
    assert.throws(()=>parseRecording({...record,...patch}));
});
test('blank labels stay unscored, deliberate negative clips and zero denominators are explicit',()=>{
  assert.equal(scoreEntries(' ',[],5000),undefined);
  assert.deepEqual(scoreEntries('none',[800],5000),{hits:0,extras:[800],missed:[],precision:0,recall:null});
  assert.deepEqual(scoreEntries('1.3',[],5000),{hits:0,extras:[],missed:[1300],precision:null,recall:0});
  for(const invalid of ['5','-2','1:20','1.1234','NaN'])assert.throws(()=>scoreEntries(invalid,[],5000));
});
test('manual one-to-one timing consumes only one event per reference and includes boundaries',()=>{
  assert.deepEqual(scoreEntries('4, 1, 1',[600,2600,3000,5600],5800),
    {hits:3,missed:[],extras:[3000],precision:.75,recall:1});
  assert.equal(scoreEntries('1, 1',[1000],2000)?.hits,1);
});
