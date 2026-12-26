import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Delivery, Snapshot } from '@relay/core';
import { checkReceipts, comparisons, evaluate } from '../scripts/alert-checks';

const load = (name: string) =>
  JSON.parse(readFileSync('evidence/rehearsal20/' + name + '.json', 'utf8'));
const snapshot: Snapshot = load('replay');
const receipts: Delivery[] = load('reconnect').records;

test('a single sensor change alters the decision with the same preceding history', () => {
  const { movement, missing, outage, fault, recorded, changed } = comparisons(snapshot, 44);
  for (const [quiet, alarm, kind] of [
    [movement, missing, 'entry'],
    [outage, fault, 'fault'],
    [changed, recorded, 'smoke'],
  ] as const) {
    assert.deepEqual(quiet.slice(0, -1), alarm.slice(0, -1));
    assert.deepEqual(evaluate(quiet), []);
    const result = evaluate(alarm);
    assert.equal(result.length, 1);
    assert.equal(result[0].kind, kind);
    assert.equal(result[0].detectedSeq, alarm.length);
    assert.equal(result[0].contacts?.length, 2);
  }
  missing[11].itemPresent = true;
  fault[5].circuit!.fault = false;
  changed[8].smokeIndex = 56;
  assert.deepEqual(missing, movement);
  assert.deepEqual(fault, outage);
  assert.deepEqual(changed, recorded);
});

test('smoke decisions use the entered value and preserve the source recording', () => {
  for (const value of [0, 44, 45, 46, 99, null]) {
    const { changed } = comparisons(snapshot, value);
    const alerts = evaluate(changed);
    assert.deepEqual(alerts.map(i => i.kind), value !== null && value >= 45 ? ['smoke'] : []);
  }
  assert.deepEqual(snapshot, load('replay'));
});

test('reject a mismatched run, incident, missing client or absent acknowledgement', () => {
  checkReceipts(receipts, snapshot);
  const [a,b] = receipts;
  assert.throws(() => checkReceipts([a], snapshot));
  for (const patch of [
    {runId: 'other'}, {incidentId: 'other'}, {display: a.display},
    {acknowledgedAt: null}, {roundTripMs: null}, {detectedSeq: b.detectedSeq + 1},
    {id: a.id}, {detectionDelayMs: 0},
  ]) {
    assert.throws(() => checkReceipts([a, {...b, ...patch}], snapshot));
  }
});
