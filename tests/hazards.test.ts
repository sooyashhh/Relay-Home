import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleContacts } from '@relay/core';
import {
  begin,
  advance,
  windowSamples,
  type Trial,
} from '../apps/server/src/simulation';
import { detect, recovered, updateIncidents } from '../apps/server/src/hazards';

function replay(trial: Trial, seed = 24) {
  const state = begin(trial, seed);
  for (let i = 0; i < windowSamples; i++) advance(state, 'fixed');
  return state.snapshot;
}

for (const [trial, comparison, kind] of [
  ['kitchen-smoke', 'ordinary-cooking', 'smoke'],
  ['kitchen-fire', 'ordinary-cooking', 'fire'],
  ['lpg-rise', 'stable-gas', 'gas'],
  ['entry-item-loss', 'ordinary-item-move', 'entry'],
] as const) {
  test(
    trial +
      ' vs ' +
      comparison +
      ' use only observed evidence and one simulated contact per channel',
    () => {
      for (const seed of [0, 1, 24, 31, 99, 316, 2147483647]) {
        const { samples, incidents } = replay(trial, seed);
        const benign = replay(comparison, seed);
        assert.deepEqual(samples.slice(0, 5), benign.samples.slice(0, 5));
        assert.equal(benign.incidents.length, 0);
        assert.equal(incidents.length, 1);
        const i = incidents[0];
        assert.equal(i.kind, kind);
        assert.ok(i.recoveredSeq && i.recoveredSeq > i.detectedSeq);
        assert.equal(detect(samples.slice(0, i.detectedSeq - 1)), undefined);
        const prefix = samples.slice(0, i.detectedSeq);
        assert.equal(detect(prefix)?.kind, kind);
        assert.deepEqual(visibleContacts(i, i.detectedSeq - 1), []);
        assert.deepEqual(
          i.contacts?.map((c) => c.channel),
          ['Family inbox', 'Simulated call'],
        );
        assert.equal(new Set(i.contacts?.map((c) => c.id)).size, 2);
        assert.equal(visibleContacts(i, i.detectedSeq).length, 2);
        const copy = structuredClone(incidents);
        updateIncidents(copy, prefix);
        assert.deepEqual(copy, incidents);
        assert.equal(
          recovered(kind, {
            ...samples.at(-1)!,
            smokeIndex: null,
            temperatureC: null,
            gasIndex: null,
            itemPresent: null,
          }),
          false,
        );
        const missing = structuredClone(prefix);
        Object.assign(missing.at(-2)!, {
          smokeIndex: null,
          temperatureC: null,
          gasIndex: null,
          itemPresent: null,
        });
        assert.equal(detect(missing), undefined);
        assert.doesNotMatch(
          JSON.stringify({ samples, incidents }),
          new RegExp(trial + '|' + comparison),
        );
      }
    },
  );
}
test('item absence alone is insufficient and fire needs temperature corroboration', () => {
  const entry = replay('entry-item-loss').samples.slice(0, 12);
  assert.equal(detect(entry)?.kind, 'entry');
  entry[6].household!.entering = false;
  assert.equal(detect(entry), undefined);
  const fire = replay('kitchen-fire');
  const prefix = fire.samples.slice(0, fire.incidents[0].detectedSeq);
  prefix.at(-1)!.temperatureC = null;
  assert.equal(detect(prefix)?.kind, 'smoke');
});
