import test from 'node:test';
import assert from 'node:assert/strict';
import { latestEntry } from '@relay/core';
import {
  begin,
  advance,
  windowSamples,
  type Trial,
} from '../apps/server/src/simulation';
import { calibrate, roomAt } from '../apps/server/src/routine';

function run(trial: Trial | null, seed = 24) {
  const state = begin(trial, seed);
  for (let n = 0; n < windowSamples; n++)
    advance(state, '2026-12-13T00:00:00Z');
  return state.snapshot;
}

test('paired returns share readings and paths, expose no labels and produce quiet causal evidence', () => {
  for (const seed of [0, 24, 83, 2147483647]) {
    const typical = run('familiar-entry', seed),
      rare = run('unusual-entry', seed);
    const profile = calibrate(seed, 28);
    for (const snapshot of [typical, rare]) {
      assert.equal(snapshot.status, 'ended');
      assert.equal(snapshot.incidents.length, 0);
      assert.doesNotMatch(
        JSON.stringify(snapshot),
        /trial|seed|familiar-entry|unusual-entry|answerKey/,
      );
      assert.equal(snapshot.samples.filter((s) => s.entry).length, 1);
      assert.equal(latestEntry(snapshot.samples, 5), undefined);
      const decision = latestEntry(snapshot.samples, 6)!;
      assert.equal(decision.seq, 7);
      assert.equal(decision.review, snapshot === rare);
      assert.equal(
        decision.observedDays,
        profile.entryDaysByHour[snapshot === rare ? 2 : 18],
      );
      assert.equal(decision.calibrationDays, 28);
      assert.deepEqual(latestEntry(snapshot.samples, 19), decision);
      for (const { household: h } of snapshot.samples) {
        assert.deepEqual(Object.keys(h!).sort(), [
          'doorOpen',
          'entering',
          'hour',
          'occupants',
          'residents',
        ]);
        assert.equal(
          h!.occupants,
          h!.residents.filter((p) => roomAt(p) !== 'outside').length,
        );
      }
    }
    const physical = (s: typeof rare) =>
      s.samples.map((sample) => ({
        ...sample,
        entry: undefined,
        household: { ...sample.household, hour: undefined },
      }));
    assert.deepEqual(physical(typical), physical(rare));
    assert.deepEqual(rare.samples, run('unusual-entry', seed).samples);
  }
});
test('ordinary stream follows a weekday morning through the passage with no drill', () => {
  const { samples, incidents } = run(null);
  assert.equal(incidents.length, 0);
  assert.deepEqual(
    [...new Set(samples.map((s) => s.household!.residents[0].place))],
    ['bed-west', 'living', 'bath'],
  );
  assert.ok(samples.every((s) => s.household!.occupants === 2 && !s.entry));
});
