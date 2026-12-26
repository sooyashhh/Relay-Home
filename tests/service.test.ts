import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { io } from 'socket.io-client';
import { testService } from '../scripts/test-service';
import { timeline, type Role, type Snapshot } from '@relay/core';

test(
  'real MongoDB, role boundaries, controls, socket delivery and restart replay',
  { timeout: 45000 },
  async () => {
    const host = await testService(65);
    const request = (path: string, token = '', body?: unknown) =>
      fetch(host.url + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    async function pair(role: Role) {
      return (
        await (
          await request('/api/pair', '', { role, code: host.code(role) })
        ).json()
      ).token as string;
    }
    const viewer = await pair('viewer'),
      faculty = await pair('examiner');
    const sock = io(host.url, { auth: { token: viewer }, reconnection: false });
    try {
      assert.equal((await request('/health')).status, 200);
      assert.equal((await request('/api/snapshot')).status, 401);
      const startId = (await (await request('/api/snapshot', viewer)).json())
        .runId;
      const cmd = {
        action: 'start',
        runId: startId,
        trial: 'kitchen-smoke',
        seed: 24,
      };
      assert.equal((await request('/api/command', viewer, cmd)).status, 403);
      const denied = await sock.timeout(3000).emitWithAck('command', cmd);
      assert.equal(denied.status, 403);
      const seen = new Set<string>();
      sock.emit('preferences', { display: 'Web dashboard', sound: false });
      sock.on('snapshot', (s: Snapshot) =>
        s.incidents.forEach((i) => {
          seen.add(i.id);
          const payload = { runId: s.runId, incidentId: i.id };
          sock.emit('rendered', { ...payload, incidentId: 'invalid' });
          sock.emit('rendered', payload);
          sock.emit('rendered', payload);
        }),
      );
      const started = await request('/api/command', faculty, cmd);
      assert.equal(started.status, 200);
      const first: Snapshot = await started.json();
      assert.equal(first.incidents.length, 0);
      assert.equal(first.samples.length, 0);
      const runId = first.runId;
      assert.equal((await request('/api/command', faculty, cmd)).status, 409);
      const op = (action: string) =>
        request('/api/command', faculty, { action, runId });
      assert.equal((await op('pause')).status, 200);
      const snap = async () =>
        (await (await request('/api/snapshot', viewer)).json()) as Snapshot;
      const paused = await snap();
      await delay(210);
      assert.deepEqual(await snap(), paused);
      assert.equal(
        (await request('/api/runs/' + runId + '/reveal', faculty)).status,
        409,
      );
      assert.equal((await op('resume')).status, 200);
      let last = await snap();
      for (let n = 0; last.status !== 'ended' && n < 100; n++) {
        await delay(70);
        last = await snap();
      }
      assert.equal(last.status, 'ended');
      assert.equal(last.incidents.length, 1);
      assert.deepEqual([...seen], [last.incidents[0].id]);
      assert.ok(!JSON.stringify(last).includes('kitchen-smoke'));
      assert.equal(
        (await request('/api/runs/' + runId + '/reveal', viewer)).status,
        403,
      );
      assert.equal(
        (
          await (
            await request('/api/runs/' + runId + '/reveal', faculty)
          ).json()
        ).trial,
        'kitchen-smoke',
      );
      const repeat: Snapshot = await (await op('repeat')).json();
      assert.notEqual(repeat.runId, runId);
      let second = repeat;
      for (let n = 0; n < 100 && second.status !== 'ended'; n++) {
        await delay(70);
        second = await snap();
      }
      assert.equal(second.runId, repeat.runId);
      assert.equal(second.status, 'ended');
      assert.equal(second.incidents.length, 1);
      assert.notEqual(second.incidents[0].id, last.incidents[0].id);
      // Only real receipt times and identifiers should differ between repetitions.
      const observations = (run: Snapshot) =>
        run.samples.map((s) => ({ ...s, receivedAt: undefined }));
      const decisions = (run: Snapshot) =>
        run.incidents.map((i) => ({
          ...i,
          id: undefined,
          contacts: i.contacts?.map((c) => ({ ...c, id: undefined })),
        }));
      assert.deepEqual(observations(second), observations(last));
      assert.deepEqual(decisions(second), decisions(last));
      assert.notEqual(second.samples[0].receivedAt, last.samples[0].receivedAt);
      const third: Snapshot = await (
        await request('/api/command', faculty, {
          action: 'repeat',
          runId: repeat.runId,
        })
      ).json();
      assert.equal(
        (
          await request('/api/command', faculty, {
            action: 'end',
            runId: third.runId,
          })
        ).status,
        200,
      );
      sock.disconnect();
      await host.restart();
      assert.equal((await request('/api/snapshot', viewer)).status, 401);
      const fresh = await pair('viewer');
      const saved: Snapshot = await (
        await request('/api/runs/' + runId + '/replay', fresh)
      ).json();
      assert.deepEqual(saved, last);
      const alert = saved.incidents[0];
      assert.equal((await request('/api/traces/' + runId)).status, 401);
      const traces = await (
        await request('/api/traces/' + runId, fresh)
      ).json();
      assert.equal(traces.length, 1);
      assert.equal(traces[0].incidentId, alert.id);
      assert.equal(traces[0].intervalMs, 65);
      assert.equal(traces[0].firstChangeSeq, 6);
      assert.equal(traces[0].detectionDelayMs, 3000);
      assert.ok(
        typeof traces[0].roundTripMs === 'number' && traces[0].roundTripMs >= 0,
      );
      assert.equal(timeline(saved, alert.detectedSeq - 2).length, 1);
      const records = timeline(saved, alert.detectedSeq - 1);
      assert.deepEqual(
        records.map((e) => e.id),
        [
          'start',
          alert.id + '/onset',
          alert.id,
          alert.id + '/inbox',
          alert.id + '/call',
        ],
      );
      assert.equal(
        records[1].time,
        saved.samples[alert.onsetSeq - 1].simMs / 1000,
      );
      assert.deepEqual(
        timeline(saved, saved.samples.length - 1)
          .slice(-2)
          .map((e) => e.id),
        [alert.id + '/recovery', 'end'],
      );
      assert.deepEqual(
        await (await request('/api/runs/' + runId + '/replay', fresh)).json(),
        saved,
      );
      assert.equal(
        (await (await request('/api/history', fresh)).json()).length,
        3,
      );
    } finally {
      sock.disconnect();
      await host.close();
    }
  },
);
