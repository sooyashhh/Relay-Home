import test from 'node:test';
import assert from 'node:assert/strict';
import {createWatch} from '../apps/server/src/watch';
import {VisitTracker} from '../packages/core/src/protection';
import type {WatchEvent,WatchIncident} from '@relay/core';

async function replay(directional:boolean){
  let now=0;
  const events:WatchEvent[]=[],incidents:WatchIncident[]=[];
  const watch=await createWatch({watchEvents:async()=>[],recordWatch:async(e,i)=>{
    events.push(e);if(i)incidents.push(i);
  }},()=>{},()=>now,'replay');
  const pin='385127';
  const {id}=await watch.act({action:'arm',mode:'motion',input:directional?'rtsp':'device',directional,pin},'laptop',true);
  return {events,incidents,watch,advance:(ms:number)=>{now+=ms;},
    pulse:(signal:string|null,crossing?:object)=>watch.act({action:'pulse',id,percent:0,fresh:signal!=='lost',signal,crossing},'laptop',true),
    disarm:()=>watch.act({action:'disarm',id,pin})};
}

test('24 virtual hours preserve independent outages, unique crossing ordinals and deduplication',async()=>{
  const r=await replay(true);
  // 1 Hz heartbeat. Drop seven samples every two hours and inject a
  // confirmed crossing twice every half hour. Never send a real notification.
  for(let second=1;second<=86400;second++){
    r.advance(1000);
    const phase=second%7200;
    if(phase>=120&&phase<=126){await r.watch.check();continue;}
    if(second%1800===0){
      const crossing={trackId:1,ordinal:second/1800,confidence:.9};
      await r.pulse('intrusion',crossing);
      await r.pulse('intrusion',crossing);
    }else await r.pulse(null);
  }
  assert.equal(r.watch.read().feedLost,false);
  assert.equal(r.watch.read().events.length,30);
  await r.disarm();
  const count=(kind:string)=>r.events.filter(e=>e.kind===kind).length;
  assert.deepEqual([count('intrusion'),count('lost'),count('recovered')],[48,12,12]);
  assert.equal(r.incidents.length,60);
  assert.ok(r.events.every(e=>e.observation?.sourceKind==='replay'));
  assert.equal(new Set(r.events.map(e=>e.observation?.eventId)).size,r.events.length);
});

test('worker linger timer resets on vision loss and alarms only for a presence-enabled watch',async()=>{
  for(const directional of [false,true]){
    const r=await replay(directional),visits=new VisitTracker();
    const emitted:number[]=[];
    for(let second=0;second<=36;second++){
      r.advance(1000);
      const signal=second===12?'visionLost':'personSeen';
      const {extra}=visits.observe(signal,false,second*1000,'Away');
      if(extra.includes('loitering'))emitted.push(second);
      await r.pulse(extra[0]??null);
    }
    assert.deepEqual(emitted,[28]);
    assert.equal(r.watch.read().alarm,directional?null:'loitering');
    assert.equal(r.incidents.length,directional?0:1);
    await r.disarm();
  }
});
