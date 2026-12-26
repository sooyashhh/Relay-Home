import assert from 'node:assert/strict';
import test from 'node:test';
import type { LabAction, Snapshot } from '@relay/core';
import { advance, beginLab, stepLab } from '../apps/server/src/simulation';
import { completed } from '../apps/server/src/sync';
import { testService } from '../scripts/test-service';

test('Free play evaluates measurements, recovery, quiet alternatives and the same sync contract',()=>{
  const cases:[LabAction[],string?][]=[
    [['take','wait','wait','return']],
    [['open','enter','take','wait','return','close']],
    [['open','enter','take','wait','wait','return','close'],'entry'],
    [['cut','wait','restore']],
    [['cut','fault','restore'],'fault'],
    [['load','wait','wait','restore'],'overload'],
    [['smoke','vent','wait']],
    [['smoke','wait','vent'],'smoke'],
    [['heat','smoke','wait','vent'],'fire'],
    [['gas','wait','wait','vent'],'gas'],
  ];
  for(const [ops,kind] of cases){
    const run=beginLab(2);
    advance(run);
    assert.equal(run.snapshot.samples.length,1);
    assert.equal(stepLab(run,'enter'),false);
    for(const op of ops)assert.ok(stepLab(run,op));
    const {samples,incidents}=run.snapshot;
    assert.deepEqual(incidents.map(i=>i.kind),kind?[kind]:[],ops.join(','));
    if(kind)assert.ok(incidents[0].recoveredSeq);
    if(ops.includes('enter')){
      assert.ok(samples[2].entry?.model);
      assert.equal(samples.filter(s=>s.entry).length,1);
    }
    while(samples.length<20)assert.equal(stepLab(run,'wait'),true);
    assert.equal(stepLab(run,'wait'),false);
    assert.deepEqual(completed.parse(run.snapshot),run.snapshot);
  }
});

test('Free play protects private steps, survives restart and isolates alternative branches',{timeout:30000},async t=>{
  const host=await testService(150);
  t.after(()=>host.close());
  async function pair(role:'viewer'|'examiner'){
    const r=await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({role,code:host.code(role)})});
    return (await r.json()).token as string;
  }
  let viewer=await pair('viewer'),examiner=await pair('examiner');
  const read=async(path='snapshot'):Promise<Snapshot>=>(await fetch(host.url+'/api/'+path,{headers:{Authorization:'Bearer '+viewer}})).json();
  let runId=(await read()).runId;
  const send=(data:object,token=examiner)=>fetch(host.url+'/api/command',{method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({runId,...data})});
  const start={action:'lab',hour:18};
  assert.equal((await send(start,viewer)).status,403);
  assert.equal((await send({...start,hour:24})).status,400);
  runId=(await (await send(start)).json()).runId;
  const tick={action:'step',seq:1,operation:'smoke'};
  assert.equal((await send(tick,viewer)).status,403);
  assert.equal((await send({...tick,incident:true})).status,400);
  assert.equal((await send({action:'resume'})).status,409);
  const race=await Promise.all([send(tick),send(tick)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  await host.restart();examiner=await pair('examiner');viewer=await pair('viewer');
  assert.equal((await read()).samples.length,2);
  assert.equal((await send({...tick,seq:2,operation:'wait'})).status,200);
  const fork={action:'branch',seq:2};
  assert.equal((await send(fork)).status,409);
  await send({action:'end'});
  const original=await read();
  assert.equal(original.incidents[0].detectedSeq,3);
  assert.equal((await send(fork,viewer)).status,403);
  assert.equal((await send({...fork,seq:3})).status,409);
  const branch=await (await send(fork)).json();
  assert.notEqual(branch.runId,runId);
  assert.deepEqual(branch.samples,original.samples.slice(0,2));
  assert.deepEqual(branch.incidents,[]);
  assert.equal((await send({...tick,seq:2})).status,409);
  runId=branch.runId;
  assert.equal((await send({...tick,seq:2,operation:'vent'})).status,200);
  assert.equal((await read()).incidents.length,0);
  assert.deepEqual(await read('runs/'+original.runId+'/replay'),original);
  assert.doesNotMatch(JSON.stringify(await read()),/operation|control|free-play|trial|lab":/);
});
