import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadEntryModel, compareEntry } from '../apps/server/src/entry-model';
import { begin, advance } from '../apps/server/src/simulation';
import {
  entryVector,
  featureNames,
  scoreEntry,
  type Model,
} from '../apps/server/src/entry-model';
import { calibrate, entryEvidence } from '../apps/server/src/routine';

function artifact(name: string) {
  return JSON.parse(readFileSync('ml/artifacts/' + name + '.json', 'utf8'));
}

test('Python and Node scores agree on every held-out eligible observation for both models', () => {
  const model: Model = artifact('personalized'),
    ablation: Model = artifact('withoutRoutine');
  assert.deepEqual(model.names, featureNames);
  assert.deepEqual(ablation.names, featureNames.slice(0, -2));
  const fixtures = artifact('parity');
  assert.equal(fixtures.length, artifact('results').eligible);
  assert.ok(fixtures.length > 0);
  for (const f of fixtures) {
    const result = scoreEntry(model, f.x),
      other = scoreEntry(ablation, f.x.slice(0, -2));
    assert.ok(Math.abs(result.score - f.score) < 1e-10, f.id);
    assert.ok(Math.abs(other.score - f.ablationScore) < 1e-10, f.id);
    assert.equal(result.review, f.score >= model.threshold);
  }
});
test('blind input prefix excludes seed, identities, labels, future and coordinates', () => {
  const profile = calibrate(24, 28);
  const samples = Array.from({ length: 20 }, (_, i) => ({
    seq: i + 1,
    ...entryEvidence(18, i + 1),
  }));
  const prefix = samples.slice(0, 7);
  const v = entryVector(prefix, profile)!;
  assert.equal(v.length, featureNames.length);
  assert.equal(entryVector(prefix.slice(0, 6), profile), null);
  const poisoned = samples.map((s, i) => ({
    ...s,
    trial: 'unusual-entry',
    label: true,
    runId: 'other',
    seed: 999,
    occupants: i < 7 ? s.occupants : 80,
    residents: [],
  }));
  assert.deepEqual(entryVector(poisoned.slice(0, 7), profile), v);
  assert.equal(entryVector([prefix[4], prefix[6]], profile), null);
});
test('recompute reported confusion counts and coverage from raw held-out CSV', () => {
  const results = artifact('results');
  const [header, ...rows] = readFileSync('ml/artifacts/predictions.csv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(','));
  const eligible = rows.filter((r) => r[header.indexOf('eligible')] === '1');
  assert.equal(eligible.length, results.eligible);
  assert.equal(rows.length - eligible.length, results.excluded);
  for (const [key, metrics] of Object.entries(results.metrics)) {
    const counts = { tp: 0, tn: 0, fp: 0, fn: 0 };
    for (const row of eligible) {
      const label = row[header.indexOf('label')],
        p = row[header.indexOf(key)];
      assert.match(p, /^[01]$/);
      counts[
        label === '1' ? (p === '1' ? 'tp' : 'fn') : p === '1' ? 'fp' : 'tn'
      ]++;
    }
    const { tp, tn, fp, fn } = counts;
    assert.deepEqual(metrics, {
      ...counts,
      accuracy: (tp + tn) / eligible.length,
      precision: tp + fp ? tp / (tp + fp) : null,
      recall: tp + fn ? tp / (tp + fn) : null,
      f1: 2 * tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : null,
    });
  }
});

test('entry review uses the observed prefix and preserves a rule-only decision without assets', () => {
  const profile = calibrate(24, 28);
  assert.equal(loadEntryModel('.relay-cache/missing-model.json'), null);
  assert.equal(loadEntryModel('package.json'), null);
  for (const h of [2, 18]) {
    const prefix = Array.from({ length: 7 }, (_, i) => ({
      ...entryEvidence(h, i + 1),
      seq: i + 1,
    }));
    assert.deepEqual(compareEntry(prefix, profile, null), {
      fixedReview: h === 2,
    });
    const both = compareEntry(prefix, profile, loadEntryModel());
    assert.equal(both.model?.review, h === 2);
    assert.equal(both.model?.terms.length, 2);
    assert.equal(both.model?.terms[0].name, 'Entry frequency');
    const state = begin(h === 2 ? 'unusual-entry' : 'familiar-entry', 24);
    for (let n = 0; n < 7; n++) advance(state, 'fixed');
    const entry = state.snapshot.samples.at(-1)?.entry;
    assert.deepEqual(entry?.model, both.model);
    assert.equal(state.snapshot.incidents.length, 0);
  }
});
