import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityObservation,
  activityDecision,
  activityTrials,
} from '../apps/server/src/activity';

test('distress and posture evidence is causal and quiet in paired ordinary examples', () => {
  const diaries = activityTrials.map((trial) =>
    Array.from({ length: 20 }, (_, i) => activityObservation(trial, i + 1)),
  );
  for (const diary of diaries)
    assert.deepEqual(diary.slice(0, 5), diaries[0].slice(0, 5));
  const outputs = diaries.map((day) =>
    day.map((_, i) => activityDecision(day.slice(0, i + 1))),
  );
  assert.equal(outputs[0].indexOf('distress') + 1, 8);
  assert.equal(outputs[2].indexOf('fall') + 1, 9);
  assert.equal(outputs[1].some(Boolean), false);
  assert.equal(outputs[3].some(Boolean), false);
  assert.equal(outputs[2].filter(Boolean).length, 1);
});
test('absent motion telemetry or a missing transition cannot establish inactivity', () => {
  const fall = Array.from({ length: 9 }, (_, i) =>
    activityObservation('fall-motion', i + 1),
  );
  assert.equal(activityDecision(fall), 'fall');
  for (const index of [5, 6, 7, 8]) {
    const gap = structuredClone(fall);
    gap[index].moving = null;
    assert.equal(activityDecision(gap), undefined);
  }
  const resting = fall.map((s) => ({
    ...s,
    posture: 'Horizontal' as const,
    moving: false,
  }));
  assert.equal(activityDecision(resting), undefined);
});

import {
  advance,
  begin,
  trials,
  windowSamples,
} from '../apps/server/src/simulation';
import { updateIncidents } from '../apps/server/src/hazards';
import { roomAt } from '../apps/server/src/routine';

test('all four activity choices have causal contacts, positions and recovery', () => {
  for (const trial of activityTrials) {
    const state = begin(trial, 24);
    const shouldAlert = trial === 'fall-motion' || trial === 'distress-signal';
    for (let i = 0; i < windowSamples; i++) {
      advance(state, 'fixed');
      const { samples, incidents } = state.snapshot;
      const current = samples.at(-1)!;
      assert.equal(roomAt(current.household!.residents[0]), 'living');
      assert.equal(current.household!.occupants, 2);
      assert.ok(!JSON.stringify(state.snapshot).includes(trial));
      if (incidents.length > 0)
        assert.ok(
          shouldAlert && current.seq >= (trial === 'fall-motion' ? 9 : 8),
        );
    }
    const incidents = state.snapshot.incidents;
    assert.equal(incidents.length, shouldAlert ? 1 : 0);
    if (shouldAlert) {
      assert.equal(incidents[0].room, 'living');
      assert.equal(
        incidents[0].recoveredSeq,
        trial === 'fall-motion' ? 16 : 15,
      );
    }
  }
});

test('redelivery of each observation never multiplies incidents or contact records in any trial', () => {
  for (const trial of trials) {
    const state = begin(trial, 24);
    for (let i = 0; i < windowSamples; i++) {
      advance(state, 'fixed');
      const { incidents, samples } = state.snapshot;
      const original = structuredClone(incidents);
      updateIncidents(incidents, samples);
      assert.deepEqual(incidents, original, trial);
      for (const incident of incidents) {
        assert.equal(incident.contacts?.length, 2);
        assert.equal(new Set(incident.contacts?.map((c) => c.id)).size, 2);
      }
    }
  }
});
