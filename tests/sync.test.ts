import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { testService } from '../scripts/test-service';
import { testRemote } from '../scripts/test-remote';
import { completed, syncConfig } from '../apps/server/src/sync';
import { advance, begin, trials } from '../apps/server/src/simulation';
import type { Role, Snapshot } from '@relay/core';

test('only completed public recordings are eligible for sync', () => {
  assert.equal(syncConfig(), undefined);
  for (const origin of [
    'http://192.0.2.2',
    'https://example.invalid/path',
    'https://user@example.invalid',
  ]) {
    assert.throws(() => syncConfig(origin, 'x'.repeat(40)));
  }
  assert.throws(() => syncConfig('https://example.invalid', 'short'));
  for (const trial of trials) {
    const run = begin(trial, 24);
    assert.equal(completed.safeParse(run.snapshot).success, false);
    for (let i = 0; i < 20; i++) advance(run);
    assert.deepEqual(completed.parse(run.snapshot), run.snapshot);
    assert.equal(
      completed.safeParse({ ...run.snapshot, trial }).success,
      false,
    );
    assert.equal(
      completed.safeParse({
        ...run.snapshot,
        samples: [{ ...run.snapshot.samples[0], seed: 24 }],
      }).success,
      false,
    );
  }
});

test(
  'outbox survives downtime and restart, replay stays immutable through repeated remote restarts',
  { timeout: 50000 },
  async (t) => {
    const remote = await testRemote();
    t.after(() => remote.close());
    const { origin, key } = remote.config;
    const host = await testService(40, 0, remote.config);
    t.after(() => host.close());
    async function pair(role: Role) {
      return (
        await (
          await fetch(host.url + '/api/pair', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, code: host.code(role) }),
          })
        ).json()
      ).token as string;
    }
    const api = (path: string, token: string, body?: unknown) =>
      fetch(host.url + '/api/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    const endpoint = origin + '/v1/runs';
    assert.equal((await fetch(endpoint)).status, 401);
    assert.equal((await fetch(host.url + '/api/synced')).status, 401);
    await remote.stop();
    const faculty = await pair('examiner');
    const current = await (await api('snapshot', faculty)).json();
    const start = await api('command', faculty, {
      action: 'start',
      trial: 'kitchen-smoke',
      seed: 24,
      runId: current.runId,
    });
    assert.equal(start.status, 200);
    let run: Snapshot = await start.json();
    for (let i = 0; i < 80 && run.status !== 'ended'; i++) {
      await delay(60);
      run = await (await api('snapshot', faculty)).json();
    }
    assert.equal(run.status, 'ended');
    assert.equal(run.incidents.length, 1);
    await delay(1150);
    const down = { enabled: true, queued: 1, runs: null };
    assert.deepEqual(await (await api('synced', faculty)).json(), down);
    await host.restart();
    const viewer = await pair('viewer');
    assert.deepEqual(await (await api('synced', viewer)).json(), down);
    await remote.start();
    const list = async () => (await api('synced', viewer)).json();
    for (let i = 0; i < 100 && (await list()).queued; i++) await delay(150);
    assert.equal((await list()).queued, 0);
    const url = endpoint + '/' + run.runId;
    const put = (value: unknown) =>
      fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(value),
      });
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await put({ ...run, trial: 'kitchen-smoke' })).status, 400);
    assert.equal((await put({ ...run, status: 'paused' })).status, 400);
    assert.equal((await put({ ...run, incidents: [] })).status, 409);
    const first = await list();
    assert.equal(first.runs.length, 1);
    for (let retry = 0; retry < 2; retry++) {
      await remote.stop();
      await remote.start();
      assert.equal((await put(run)).status, 200);
      assert.deepEqual(await list(), first);
      assert.deepEqual(
        await (await api('synced/' + run.runId, viewer)).json(),
        run,
      );
    }
  },
);
