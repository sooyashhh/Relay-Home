import assert from 'node:assert/strict';
import type { Delivery, Incident, Sample, Snapshot } from '@relay/core';
import { updateIncidents } from '../apps/server/src/hazards';
import { observe } from '../apps/server/src/simulation';

// Only observations enter the detector. Never copy an incident from the recording.
export function evaluate(samples: Sample[]) {
  const prefix: Sample[] = [];
  const incidents: Incident[] = [];
  for (const sample of samples) {
    prefix.push(sample);
    updateIncidents(incidents, prefix);
  }
  return incidents;
}

export function comparisons(snapshot: Snapshot, smoke: number | null) {
  // Start with two benign inputs and a recorded prefix. In each pair only
  // one sensor value changes. End the window at the disputed observation.
  const movement = Array.from({ length: 12 }, (_, i) =>
    observe('ordinary-item-move', 24, i + 1, 'offline'),
  );
  const missing = structuredClone(movement);
  missing[11].itemPresent = false;
  const outage = Array.from({ length: 6 }, (_, i) =>
    observe('scheduled-outage', 24, i + 1, 'offline'),
  );
  const fault = structuredClone(outage);
  fault[5].circuit!.fault = true;
  const recorded = snapshot.samples.slice(0, 9);
  const changed = structuredClone(recorded);
  changed[8].smokeIndex = smoke;
  return { movement, missing, outage, fault, recorded, changed };
}

export function checkReceipts(records: Delivery[], snapshot: Snapshot) {
  assert.equal(snapshot.incidents.length, 1);
  const [incident] = snapshot.incidents;
  assert.equal(records.length, 2);
  assert.deepEqual(records.map(r => r.display).sort(), ['Android app', 'Web dashboard']);
  assert.equal(new Set(records.map(r => r.id)).size, 2);
  for (const row of records) {
    assert.equal(row.runId, snapshot.runId);
    assert.equal(row.incidentId, incident.id);
    assert.equal(row.detectedSeq, incident.detectedSeq);
    assert.equal(row.onsetSeq, incident.onsetSeq);
    assert.ok(row.firstChangeSeq >= 1 && row.firstChangeSeq <= row.onsetSeq);
    const elapsed = snapshot.samples[row.detectedSeq - 1].simMs -
      snapshot.samples[row.firstChangeSeq - 1].simMs;
    assert.equal(row.detectionDelayMs, elapsed);
    assert.ok(row.acknowledgedAt && Number.isFinite(Date.parse(row.acknowledgedAt)));
    assert.ok(row.roundTripMs !== null && Number.isFinite(row.roundTripMs) && row.roundTripMs >= 0);
  }
  assert.equal(records[0].firstChangeSeq, records[1].firstChangeSeq);
}
