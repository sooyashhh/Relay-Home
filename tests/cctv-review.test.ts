import test from 'node:test';
import assert from 'node:assert/strict';
import {clipWatch,type Check} from '../packages/core/src/cctv-review';
import {defaultZone,fullHeightGate} from '@relay/core';

const begin=(mode:Check,visitor=false,start=0)=>clipWatch({
  zone:defaultZone,gate:fullHeightGate(),mode,visitor,profile:'Away',
},start,416,234);
function scene(change=(x:number,y:number)=>x+y<0){
  return Uint8Array.from({length:96*54},(_,i)=>{
    const x=i%96,y=Math.floor(i/96),pattern=(x+y)%2?185:60;
    return change((x+.5)/96,(y+.5)/54)?245-pattern:pattern;
  });
}
const calm=scene(),central=scene((x,y)=>x>.29&&x<.71&&y>.29&&y<.71);
test('CCTV review uses source time, suppresses duplicates and rejects rewinds',()=>{
  for(const mode of ['item','door','window'] as const){
    const start=2040000,read=begin(mode,false,start);
    read(calm,start);
    const events=Array.from({length:40},(_,i)=>read(central,start+200*(i+1)).events).flat();
    assert.deepEqual(events.map(e=>[e.kind,e.ms-start]),[[mode==='item'?'changed':mode+'Change',mode==='item'?2800:5200]]);
    assert.throws(()=>read(calm,start));
  }
});
test('CCTV review protects corners, respects a selected zone and flags a covered view',()=>{
  const corner=scene((x,y)=>x<.2&&y<.25);
  for(const mode of ['whole','motion'] as const){
    const read=begin(mode);
    const events=Array.from({length:12},(_,i)=>read(i%2?corner:calm,200*i).events).flat();
    assert.deepEqual(events.map(e=>e.kind),mode==='whole'?['movement']:[]);
    const blocked=Array.from({length:12},(_,i)=>read(new Uint8Array(5184),2400+200*i).events).flat();
    assert.deepEqual(blocked.map(e=>e.kind),['obscured']);
  }
});
test('CCTV review allows one timely door visitor only, never a window or a second crossing',()=>{
  const bands=[0,1,2].map(n=>scene((x,y)=>y>.30&&y<.70&&x>.28+n*.15&&x<.415+n*.15));
  for(const mode of ['door','window'] as const)for(const t of [1200,30000]){
    const read=begin(mode,true);
    for(let i=0;i<t;i+=200)read(calm,i);
    const pass=(at:number)=>bands.flatMap((f,i)=>read(f,at+i*200).events.map(e=>e.kind));
    assert.deepEqual(pass(t),[mode==='window'?'windowPass':t<30000?'expected':'doorPass']);
    for(let i=0;i<6;i++)read(calm,t+600+i*200);
    assert(pass(t+1800).includes('secondPass'));
  }
});
test('CCTV review requires AI and a confirmed inward track for entry, keeps distinct tracks',()=>{
  assert.throws(()=>begin('entry')(calm,0));
  for(const right of [true,false]){
    const read=begin('entry');
    const events=[.22,.28,.36,.44,.51,.58,.65,.71].flatMap((x,i)=>read(calm,i*200,{
      signal:'groupSeen',bodies:[60,130].map(y=>({x:416*(right?x:1-x),y,h:65,score:.94})),
    }).events);
    assert.deepEqual(events.map(e=>[e.kind,e.track]),right?[['intrusion',1],['intrusion',2]]:[]);
  }
});
test('CCTV review keeps person, visit, replay and degraded findings independent of live state',()=>{
  const read=begin('motion');
  assert.deepEqual(read(calm,0,{signal:'personSeen',extra:['loitering','returnVisits']}).events.map(e=>e.kind),
    ['personSeen','loitering','returnVisits']);
  assert.deepEqual(read(calm,200,{signal:'replayRisk',degraded:true,extra:['possibleFall']}).events.map(e=>e.kind),
    ['visionLost','replayRisk','possibleFall']);
});
