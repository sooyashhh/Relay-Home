import test from 'node:test';
import assert from 'node:assert/strict';
import { detector, defaultZone, wholeFrame, frameH, frameW, measureFrame, type WatchEvent } from '@relay/core';
import {phoneCommand} from '../scripts/windows/phone-camera';
import { createWatch } from '../apps/server/src/watch';
import { testService } from '../scripts/test-service';

const source=Uint8Array.from({length:frameW*frameH},(_,i)=>70+(i*7%48));
test('whole frame watches every tile, rejects brief motion and compensates exposure',()=>{
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const x=col===3?frameW-8:col*24,y=row===2?frameH-8:row*18;
    const moving=source.map((v,i)=>i%frameW>=x&&i%frameW<x+8&&Math.floor(i/frameW)>=y&&Math.floor(i/frameW)<y+8?v+80:v);
    const check=detector(source,wholeFrame,'motion');
    assert.equal(check(moving,0).signal,null);
    assert.equal(check(source,200).signal,null);
    assert.equal(check(moving,400).signal,null);
    assert.equal(check(source,600).signal,'movement');
    assert.equal(check(source,800).signal,null);
  }
  const check=detector(source,wholeFrame,'motion');
  for(let i=0;i<15;i++)assert.equal(check(i%2?source.map(v=>v+38):source,i*200).signal,null);
  for(let i=0;i<9;i++)assert.equal(check(new Uint8Array(source.length),3000+i*200).signal,i===8?'obscured':null);
});
test('only non-directional motion accepts an exact full-frame phone zone',()=>{
  const request={action:'phoneArm',stream:'82335e83-69c5-4fcc-abab-b8e98583a453',pin:'123456',mode:'motion',
    zone:wholeFrame,directional:false,profile:'Away',family:false,fallWatch:false,pictures:'off',sound:false,gate:{}};
  assert(phoneCommand.safeParse(request).success);
  for(const changes of [{directional:true},{mode:'item'},{mode:'door'},{zone:{...wholeFrame,width:.98}},{zone:{...wholeFrame,x:.01}}])
    assert(!phoneCommand.safeParse({...request,...changes}).success);
});
const removed=source.map((v,i)=>Math.abs(i%frameW-48)<15&&Math.abs(i/frameW-27)<10?v+80:v);
test('watch rejects passing objects, brightness shifts and outside movement, distinguishes sustained changes and obstruction',()=>{
  const item=detector(source,defaultZone,'item');
  const bright=source.map(v=>v+25);
  assert.equal(measureFrame(source,bright,defaultZone).percent,0);
  for(let i=0;i<20;i++){
    assert.equal(item(i<6?removed:bright,i*200).signal,null);
  }
  const edge=source.map((v,i)=>i%frameW<12?v+70:v);
  assert.equal(measureFrame(source,edge,defaultZone).percent,0);
  for(let i=0;i<13;i++) assert.equal(item(removed,4000+i*200).signal,null);
  assert.equal(item(removed,6600).signal,'changed');
  assert.equal(item(removed,10000).signal,null);
  const dark=new Uint8Array(source.length);
  for(let i=0;i<8;i++)assert.equal(item(dark,10500+i*200).signal,null);
  assert.equal(item(dark,12100).signal,'obscured');
  const entrance=detector(source,defaultZone,'motion');
  for(let i=0;i<3;i++)assert.equal(entrance(i%2?source:removed,i*200).signal,null);
  assert.equal(entrance(source,600).signal,'movement');
});

test('watch latches a single event, detects stale camera, preserves history and never rearms after restart',async()=>{
  let t=0;
  const events:WatchEvent[]=[];
  const store={watchEvents:async()=>events.slice(),recordWatch:async(e:WatchEvent)=>{events.unshift(e);}};
  const watch=await createWatch(store,()=>{},()=>t);
  const arm={action:'arm',mode:'item',pin:'128926'};
  const {id}=await watch.act(arm);
  await assert.rejects(watch.act(arm),/already active/);
  const pulse={action:'pulse',signal:'changed',percent:55,id};
  await assert.rejects(watch.act({...pulse,frame:'pixels'}),/Invalid/);
  await assert.rejects(watch.act({...pulse,signal:'movement'}),/does not match/);
  await watch.act(pulse);await watch.act(pulse);
  assert.equal(events.length,2);
  t=6600;
  await watch.check();
  assert.equal(watch.read().feedLost,true);
  assert.equal(watch.read().alarm,'changed');
  await watch.act({...pulse,signal:null});
  assert.equal(watch.read().feedLost,true);
  await assert.rejects(watch.act({action:'disarm',id,pin:'123456'}),/Incorrect/);
  await watch.act({action:'disarm',id,pin:arm.pin});
  await watch.act(arm);
  await assert.rejects(watch.act(pulse),/session changed/);
  const restored=await createWatch(store,()=>{},()=>t);
  assert.equal(restored.read().id,null);
  assert.equal(events[0].kind,'interrupted');
  assert.ok(!JSON.stringify(events).includes(arm.pin));
});

test('a disarm between the heartbeat deadline and next timer preserves the fault',async()=>{
  let now=0;
  const events:WatchEvent[]=[];
  const watch=await createWatch({watchEvents:async()=>[],recordWatch:async e=>{events.push(e);}},()=>{},()=>now);
  const arm={action:'arm',mode:'item',pin:'128926'};
  const {id}=await watch.act(arm,'phone');
  now=6500;
  await watch.act({action:'disarm',id,pin:arm.pin},'phone');
  await watch.check();
  assert.deepEqual(events.map(e=>e.kind),['armed','lost','disarmed']);
});

test('resident cannot arm or disable watch, stale camera trips even without new frames',async()=>{
  const host=await testService();
  try{
    const token=async(role:'examiner'|'viewer')=>{
      const res=await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({code:host.code(role),role})});
      return (await res.json()).token;
    };
    const post=(auth:string,body:object)=>fetch(host.url+'/api/watch',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify(body)});
    const viewer=await token('viewer'), owner=await token('examiner');
    const command={action:'arm',mode:'item',pin:'459016'};
    assert.equal((await post(viewer,command)).status,403);
    const {id}=await (await post(owner,command)).json();
    assert.ok(id);
    const disarm={action:'disarm',id,pin:command.pin};
    assert.equal((await post(viewer,disarm)).status,403);
    await new Promise(resolve=>setTimeout(resolve,7400));
    const result=await (await post(owner,disarm)).json();
    assert.deepEqual(result.events.map((e:WatchEvent)=>e.kind),['disarmed','lost','armed']);
    await host.restart();
    const auth=await token('examiner');
    const restored=await (await post(auth,command)).json();
    assert.equal(restored.events[2].kind,'lost');
    await post(auth,{...disarm,id:restored.id});
  }finally{await host.close();}
});
