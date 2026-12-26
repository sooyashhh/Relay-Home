import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { decisionAt, type Snapshot } from '@relay/core';
import { advance, prepare } from '../apps/server/src/simulation';
import { completed } from '../apps/server/src/sync';
import { testService } from '../scripts/test-service';

test('manual input changes only sensor evidence and preserves replay and sync contracts', () => {
  for (const [sensor, reading, kind] of [
    ['smoke', 44, null], ['smoke', 45, 'smoke'], ['smoke', null, null],
    ['smoke', 100, 'smoke'], ['shelf', true, null], ['shelf', false, 'entry'],
    ['panel', true, 'fault'], ['panel', false, null],
  ] as const) {
    const run = prepare(sensor);
    const at = decisionAt[sensor];
    for (let i = 0; i < 22; i++) advance(run);
    assert.equal(run.snapshot.status, 'paused');
    assert.equal(run.snapshot.samples.length, at - 1);
    assert.equal(run.snapshot.incidents.length, 0);
    run.control!.reading = reading;
    run.snapshot.status = 'running';
    for (let i = 0; i < 22; i++) advance(run);
    if (kind) {
      assert.equal(run.snapshot.status, 'paused');
      assert.equal(run.snapshot.samples.length, at + 2);
      assert.equal(run.snapshot.incidents[0].recoveredSeq, null);
      run.snapshot.status = 'running';
      for (let i = 0; i < 22; i++) advance(run);
    }
    const result = run.snapshot;
    const sample = result.samples[at - 1];
    assert.equal(sensor === 'smoke' ? sample.smokeIndex :
      sensor === 'panel' ? sample.circuit?.fault : sample.itemPresent, reading);
    assert.deepEqual(result.incidents.map(i => i.kind), kind ? [kind] : []);
    if (kind) {
      assert.equal(result.incidents[0].detectedSeq, at);
      assert.ok(result.incidents[0].recoveredSeq);
      assert.equal(result.incidents[0].contacts?.length, 2);
    }
    assert.deepEqual(completed.parse(result), result);
  }
});

test('examiner input survives restart, serializes once and repeats without leaking', {timeout:30000}, async t => {
  const host = await testService(70);
  t.after(() => host.close());
  async function pair(role: 'viewer'|'examiner') {
    const res = await fetch(host.url + '/api/pair', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({role, code:host.code(role)}),
    });
    return (await res.json()).token as string;
  }
  let viewer = await pair('viewer'), examiner = await pair('examiner');
  const get = (path = 'snapshot', token = viewer) =>
    fetch(host.url+'/api/'+path,{headers:{Authorization:'Bearer '+token}});
  const snapshot = async (): Promise<Snapshot> => (await get()).json();
  let runId = (await snapshot()).runId;
  const send = (action: string, params = {}, token = examiner) =>
    fetch(host.url+'/api/command',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body: JSON.stringify({action,runId,...params}),
    });
  async function until(status: string) {
    for (let i = 0; i < 150; i++) {
      const s = await snapshot();
      if (s.status === status) return s;
      await wait(50);
    }
    throw Error('Did not reach '+status);
  }
  const sensor = 'smoke', choice = {sensor, reading:45};
  assert.equal((await send('prepare',{sensor},viewer)).status,403);
  runId = (await (await send('prepare',{sensor})).json()).runId;
  const paused = await until('paused');
  assert.equal(paused.samples.length,8);
  assert.equal((await send('resume')).status,409);
  assert.equal((await get('runs/'+runId+'/reveal',examiner)).status,409);
  await host.restart();
  viewer = await pair('viewer');
  examiner = await pair('examiner');
  assert.deepEqual(await snapshot(),paused);
  assert.equal((await send('submit',choice,viewer)).status,403);
  assert.equal((await send('submit',{...choice, reading:101})).status,400);
  assert.equal((await send('submit',{...choice, reading:false})).status,400);
  assert.equal((await send('submit',{sensor:'panel',reading:true})).status,409);
  const replies = await Promise.all([send('submit',choice),send('submit',choice)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  const held = await until('paused');
  assert.equal(held.samples.length,11);
  assert.equal((await send('resume')).status,200);
  const finished = await until('ended');
  assert.equal(finished.incidents.length,1);
  assert.equal(finished.samples[8].smokeIndex,45);
  assert.equal((await get('runs/'+runId+'/reveal')).status,403);
  assert.equal((await (await get('runs/'+runId+'/reveal',examiner)).json()).reading,45);
  assert.deepEqual(await (await get('runs/'+runId+'/replay')).json(),finished);
  assert.doesNotMatch(JSON.stringify(finished), /"(control|trial|seed|sensor|reading)":/);
  const repeated = await (await send('repeat')).json();
  assert.notEqual(repeated.runId,runId);
  assert.equal((await send('submit',choice)).status,409);
  runId = repeated.runId;
  assert.equal((await until('paused')).samples.length,11);
  assert.equal((await send('resume')).status,200);
  const again = await until('ended');
  assert.deepEqual(again.samples.map(s=>s.smokeIndex),finished.samples.map(s=>s.smokeIndex));
  assert.notEqual(again.incidents[0].id,finished.incidents[0].id);
});
