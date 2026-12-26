import test from 'node:test';
import assert from 'node:assert/strict';
import type {WatchIncident} from '@relay/core';
import {createWatch} from '../apps/server/src/watch';
import {alertQueue} from '../scripts/windows/dispatch';
import {testService} from '../scripts/test-service';

async function fixture(window=30000){
  const incidents:WatchIncident[]=[];
  let now=100000;
  const w=await createWatch({watchEvents:async()=>[],recordWatch:async(_,i)=>{if(i)incidents.push(i);},
    ackWatch:async(id,at)=>{const i=incidents.find(x=>x.incidentId===id);if(i)i.acknowledgedAt??=at;return !!i;}},
  ()=>{},()=>now,'live',window);
  const pin='437612';
  const {id}=await w.act({action:'arm',pin,mode:'motion',directional:true});
  const pulse=(signal:string|null,extra={})=>w.act({action:'pulse',id,signal,percent:0,...extra});
  const enter=(ordinal=1)=>pulse('intrusion',{crossing:{trackId:2,ordinal,confidence:.9}});
  return {w,incidents,pulse,enter,phase:()=>w.read().response?.phase,advance:(ms:number)=>{now+=ms;},
    disarm:()=>w.act({id,action:'disarm',pin})};
}
test('decision table keeps health, entry, human acknowledgement and disarm separate',async()=>{
  const {w,incidents,pulse,enter,advance,phase,disarm}=await fixture();
  assert.equal(phase(),'armed');
  await pulse('personSeen');assert.equal(phase(),'armed');
  await pulse('lost');assert.equal(phase(),'warning');assert.equal(incidents[0].severity,'fault');
  await pulse(null,{fresh:true});advance(550);await pulse(null,{fresh:true});assert.equal(phase(),'recovery');
  advance(3000);await pulse(null,{fresh:true});assert.equal(phase(),'armed');
  await enter();await pulse('familySeen');assert.equal(phase(),'alarm');
  await pulse('lost');assert.equal(incidents[2].relatedIncidentId,incidents[1].incidentId);
  assert.equal(w.read().response?.linkedWarning,incidents[2].incidentId);
  await w.acknowledge(incidents[1].incidentId);
  assert.equal(phase(),'acknowledged');assert.equal(w.read().feedLost,true);
  assert.equal(w.read().alarm,'intrusion');assert.ok(w.read().id);
  await enter(2);assert.equal(phase(),'alarm');await disarm();assert.equal(phase(),'disarmed');
});
test('visibility outside configured time window is independent',async()=>{
  const f=await fixture(900);await f.enter();f.advance(901);await f.pulse('obscured');
  assert.equal(f.incidents[1].relatedIncidentId,undefined);
  assert.equal(f.w.read().response?.linkedWarning,undefined);
});
test('notification mock deduplicates, retries at most twice and excludes replay',async()=>{
  const f=await fixture();await f.enter();
  for(const succeeds of [true,false]){
    const statuses:string[]=[],delays:number[]=[];
    let attempts=0;
    const q=alertQueue(async()=>++attempts===3&&succeeds?'accepted':'retry',async(_,channel,result)=>{
      assert.equal(channel,'ntfy');statuses.push(result);
    },()=>100000,async ms=>{delays.push(ms);});
    const state=f.w.read();
    q.observe({...state,events:state.events.map(e=>({...e,observation:{...e.observation!,sourceKind:'replay'}}))});
    await q.flush();assert.equal(attempts,0);
    q.observe(state);q.observe(state);await q.flush();q.observe(state);await q.flush();
    assert.deepEqual(delays,[1500,5000]);assert.deepEqual(statuses,['queued','retry','retry',succeeds?'accepted':'failed']);
    q.close();
  }
});
test('persistent delivery receipts and acknowledgement are idempotent and evidence is removable',async()=>{
  const host=await testService();
  try{
    const {id}=await host.radio.desktop({action:'arm',pin:'654321',mode:'item'});
    await host.radio.desktop({action:'pulse',id,signal:'obscured',percent:0});
    const [{incidentId}]=await host.radio.incidents();
    for(const status of ['queued','accepted','received','received'])await host.radio.delivery(incidentId,'test',status);
    await host.radio.evidence(id!,'obscured','ref');
    await host.radio.acknowledge(incidentId);await host.radio.acknowledge(incidentId);
    const [row]=await host.radio.incidents();
    assert.ok(row.acknowledgedAt);assert.deepEqual(row.evidenceRefs,['ref']);
    assert.equal(row.deliveryAttempts.length,3);
    await host.radio.removeEvidence('ref');await host.restart();
    const restored=(await host.radio.incidents()).find(i=>i.incidentId===incidentId)!;
    assert.deepEqual(restored.evidenceRefs,[]);assert.equal(restored.acknowledgedAt,row.acknowledgedAt);
  }finally{await host.close();}
});
