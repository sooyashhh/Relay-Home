import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultGate,feet,gateTracker,validGate,type WatchEvent,type WatchIncident} from '@relay/core';
import {createWatch} from '../apps/server/src/watch';

const foot=(x:number,y=.6)=>({x,y,confidence:.91});
function run(xs:(number|null)[],y=.6){
  const tick=gateTracker(defaultGate);
  return xs.flatMap((x,i)=>tick(x===null?[]:[foot(x,y)],i*250));
}
test('pass-by, exit, hovering, bypass, stale tracks and inward confirmation',()=>{
  for(const xs of [[.2,.26,.31,.32],[.72,.65,.51,.34,.22],[.3,.35,.46,.44,.47,.48,.46],
    [.25,.33,.49,.6,.38],[.2,.3,null,null,null,null,null,.5,.6,.69]]){
    assert.deepEqual(run(xs),[]);
  }
  assert.deepEqual(run([.2,.3,.41,.53,.62],.95),[]);
  assert.equal(run([.2,.27,.35,null,.53,.62,.71,.73]).length,1);
  assert.deepEqual(run([.24,.36,.53,.61,.46,.33,.3,.43,.55,.64]).map(c=>c.ordinal),[1,2]);
});
test('two concurrent people, finite gate and rotated crop coordinates',()=>{
  const tick=gateTracker(defaultGate);
  assert.deepEqual([.24,.33,.43,.51,.63].flatMap((x,i)=>tick([foot(x,.75),foot(x,.36)],i*250))
    .map(c=>c.trackId),[1,2]);
  assert.equal(validGate({...defaultGate,b:defaultGate.a}),false);
  assert.deepEqual(feet([{x:208,y:97,h:40,score:.85}],1280,720),[footWithScore(.5,.5)]);
  assert.deepEqual(feet([{x:117,y:188,h:40,score:.85}],720,1280),[footWithScore(.5,.5)]);
  function footWithScore(x:number,y:number){return {x,y,confidence:.85};}
});
test('armed gate deduplicates retries, preserves faults and re-arms with independent IDs',async()=>{
  let now=0;
  const events:WatchEvent[]=[],incidents:WatchIncident[]=[];
  const hub=await createWatch({watchEvents:async()=>[],recordWatch:async(e,i)=>{
    events.push(e);if(i)incidents.push(i);
  }},()=>{},()=>now,'replay');
  const pin='432187';
  for(let i=0;i<2;i++){
    const {id}=await hub.act({action:'arm',pin,mode:'motion',directional:true});
    const pulse=(signal:string|null,extra={})=>hub.act({action:'pulse',id,signal,percent:0,...extra});
    for(const s of ['movement','groupSeen','personSeen','loitering','unmatched'])await pulse(s);
    assert.equal(hub.read().alarm,null);
    await assert.rejects(pulse('intrusion'),/crossing/);
    const [crossing]=run([.24,.35,.44,.53,.62]);
    await pulse('intrusion',{crossing});await pulse('intrusion',{crossing});
    assert.equal(hub.read().alarm,'intrusion');
    await pulse('obscured');
    now+=6700;await hub.check();await hub.check();
    await pulse(null,{fresh:true});
    assert.ok(hub.read().feedLost);
    now+=800;await pulse(null,{fresh:true});
    assert.equal(hub.read().feedLost,false);
    assert.equal(hub.read().alarm,'intrusion');
    await hub.act({action:'disarm',id,pin});
  }
  assert.equal(new Set(events.map(e=>e.observation?.eventId)).size,events.length);
  assert.deepEqual(events.map(e=>e.kind),Array(2).fill(['armed','intrusion','obscured','lost','recovered','disarmed']).flat());
  assert.equal(incidents.filter(i=>i.severity==='high').length,2);
  assert.equal(incidents[0].relatedEventIds[0],events[1].observation?.eventId);
  assert.equal(events[1].observation?.sourceKind,'replay');
  assert.equal(events[1].observation?.direction,'inward');
});
