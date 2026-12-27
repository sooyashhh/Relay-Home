import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraGateTracker,defaultGate,fullHeightGate,feet,gateTracker,validGate,type WatchEvent,type WatchIncident} from '@relay/core';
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
test('curved paths cross the actual finite segment, including inside the jitter band',()=>{
  const curve=(path:number[][],mirror=false)=>{
    const tick=gateTracker(defaultGate);
    return path.flatMap(([x,y],i)=>tick([foot(x,mirror?1.04-y:y)],i*250));
  };
  // Gate endpoints at y=.16 and .88. The straight chord between the two
  // far-side samples cuts the wrong side of the endpoint in both examples.
  for(const mirror of [false,true]){
    assert.deepEqual(curve([[.32,.73],[.39,.81],[.44,.90],[.48,.92],[.51,.85],[.56,.8],[.6,.76]],mirror),[]);
    assert.equal(curve([[.32,.91],[.39,.93],[.44,.84],[.48,.83],[.51,.87],[.56,.82],[.6,.76]],mirror).length,1);
  }
  assert.equal(curve([[.31,.6],[.39,.6],[.46,.6],[.46,.6],[.51,.6],[.57,.6]]).length,1);
  // A second crossing around the end cancels a tentative one in the band.
  assert.deepEqual(curve([[.31,.8],[.39,.8],[.47,.82],[.45,.87],[.47,.94],[.52,.85],[.57,.8]]),[]);
});
test('an explicit interruption breaks continuity but retains unique crossing IDs',()=>{
  const tick=gateTracker(defaultGate);
  let now=0;
  const walk=(xs:number[])=>xs.flatMap(x=>tick([foot(x)],now+=250)).map(c=>c.trackId);
  assert.deepEqual(walk([.24,.32,.41]),[]);
  tick.interrupt();
  assert.deepEqual(walk([.51,.6,.7]),[]);
  tick.interrupt();
  assert.deepEqual(walk([.24,.32,.41,.51,.6,.7]),[3]);
  tick.interrupt();
  assert.deepEqual(walk([.24,.32,.41,.51,.6,.7]),[4]);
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

test('full-height Nano includes clipped feet only inside the explicit preset',()=>{
  for(const right of [true,false]){
    const g=fullHeightGate(right);
    assert.ok(validGate(g));
    const xs=[.22,.31,.4,.52,.59,.65,.72].map(x=>right?x:1-x);
    const path=(mode:'nano'|'wide',gate=g,cut=false)=>{
      const track=cameraGateTracker(gate);
      return xs.flatMap((x,i)=>{
        if(cut&&i===3)track.interrupt();
        const point=foot(x,1),hits=track([point],i*200,mode);
        assert.equal(point.y,1);
        return hits;
      });
    };
    assert.equal(path('nano').length,1);
    assert.equal(path('wide').length,0);
    assert.equal(path('nano',g,true).length,0);
    assert.equal(path('nano',{...g,area:g.area.map(p=>({...p,y:p.y*.99}))}).length,0);
    assert.equal(path('nano',defaultGate).length,0);
  }
});
