import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, begin, windowSamples } from '../apps/server/src/simulation';
import { Pairing } from '../apps/server/src/pairing';
import { smokeDecision, activePower } from '@relay/core';
test('seeded excursions produce a single recoverable incident or benign cooking', () => {
  for (const seed of [0, 1, 24, 2147483647]) {
    const drills = [
      begin('kitchen-smoke', seed),
      begin('kitchen-smoke', seed),
      begin('ordinary-cooking', seed),
    ];
    for (const run of drills)
      for (let n = 0; n < windowSamples + 4; n++) advance(run, 'fixed');
    const [a, b, benign] = drills.map((r) => r.snapshot);
    assert.equal(a.samples.length, 20);
    assert.equal(a.status, 'ended');
    assert.deepEqual(a.samples, b.samples);
    assert.deepEqual(a.samples.slice(0, 5), benign.samples.slice(0, 5));
    assert.equal(benign.incidents.length, 0);
    assert.equal(a.incidents.length, 1);
    const { onsetSeq, detectedSeq, recoveredSeq } = a.incidents[0];
    assert.ok(
      recoveredSeq &&
        recoveredSeq > detectedSeq &&
        detectedSeq === onsetSeq + 1,
    );
    assert.equal(detectedSeq, b.incidents[0].detectedSeq);
    const sample = a.samples[detectedSeq - 1];
    assert.equal(
      smokeDecision(a.samples[onsetSeq - 1], { ...sample, smokeIndex: null }),
      false,
    );
    assert.equal(
      smokeDecision(a.samples[onsetSeq - 1], {
        ...sample,
        seq: detectedSeq + 1,
      }),
      false,
    );
  }
});
test('pair codes expire, are role-bound and single use; blocked attempts recover', () => {
  let now = 0;
  const p = new Pairing(() => now);
  const code = p.issue('examiner');
  for (let i = 0; i < 5; i++)
    assert.equal(p.redeem('device', 'viewer', code).status, 401);
  assert.equal(p.redeem('device', 'examiner', code).status, 429);
  now += 60001;
  const result = p.redeem('device', 'examiner', code);
  assert.equal(result.status, 200);
  assert.equal(p.role(result.token), 'examiner');
  assert.equal(p.redeem('device', 'examiner', code).status, 401);
  const old = p.issue('viewer');
  now += 300001;
  assert.equal(p.redeem('device', 'viewer', old).status, 401);
  now += 4 * 3600000;
  assert.equal(p.role(result.token), undefined);
});
test('unity power factor example, missing telemetry and de-energized supply', () => {
  assert.equal(activePower(230, 5), 1150);
  assert.equal(activePower(0, null), 0);
  assert.equal(activePower(null, 5), null);
  assert.equal(activePower(230, null), null);
});
