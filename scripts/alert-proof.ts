import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drillTitle, type Delivery, type Snapshot } from '@relay/core';
import { checkReceipts, comparisons, evaluate } from './alert-checks';

const args = process.argv.slice(2);
const input = args[0] ?? '44';
if (args.length > 1 || !/^(?:missing|\d{1,3})$/.test(input)) {
  console.error('Use npm.cmd run demo:proof -- 44 or supply a whole index from 0 to 999 or missing.');
  process.exit(1);
}
const read = (name: string) =>
  JSON.parse(readFileSync('evidence/rehearsal20/' + name + '.json', 'utf8'));
const snapshot: Snapshot = read('replay');
const receipt = read('reconnect');
const sync = read('sync');
const verified = read('verified');
const records: Delivery[] = receipt.records;
const [incident] = snapshot.incidents;
checkReceipts(records, snapshot);
for (const evidence of [receipt, sync, verified]) {
  assert.equal(evidence.runId, snapshot.runId);
  assert.equal(evidence.incident, incident.id);
}
assert.equal(verified.apkSha256, receipt.apkSha256);
assert.equal(verified.detection, incident.detectedSeq);
assert.equal(verified.cacheUnchanged, true);
assert.equal(verified.soundsUnchanged, true);
assert.equal(receipt.soundRows, 1);
assert.deepEqual(receipt.contacts, incident.contacts);
assert.deepEqual(incident.contacts?.map(c => c.channel), ['Family inbox', 'Simulated call']);
assert.equal(sync.queuedDuringOutage, 1);
assert.equal(sync.queued, 0);
assert.equal(sync.restartsAfterSync, 2);
assert.equal(receipt.before, incident.detectedSeq);
assert.equal(receipt.restored, snapshot.samples.at(-1)?.seq);
assert.ok(receipt.restored > receipt.before);
const matches = sync.runs.filter((row: { runId: string }) => row.runId === snapshot.runId);
assert.equal(matches.length, 1);
assert.equal(matches[0].incidents, 1);

const smoke = input === 'missing' ? null : Number(input);
const samples = comparisons(snapshot, smoke);
assert.equal(samples.recorded[7].smokeIndex, 45);
assert.equal(samples.recorded[8].smokeIndex, 56);
assert.equal(samples.movement[11].itemPresent, true);
assert.equal(samples.outage[5].circuit?.voltageV, 0);
assert.equal(samples.outage[5].circuit?.fault, false);
const decisions = [
  ['Item returned at #12', samples.movement],
  ['Item still absent at #12', samples.missing],
  ['0 V, panel fault off', samples.outage],
  ['0 V, panel fault on', samples.fault],
  ['Smoke 45 then 56', samples.recorded],
  ['Smoke 45 then ' + (smoke ?? 'missing'), samples.changed],
] as const;
console.log('\nSMART HOME SECURITY AND EMERGENCY ALERT SYSTEM');
console.log('Simulation | One reading changes per pair. No live messages are sent.\n');
for (const [name, stream] of decisions) {
  const incidents = evaluate(stream);
  const [alert] = incidents;
  assert.ok(incidents.length <= 1);
  if (stream === samples.recorded) assert.equal(alert?.evidence, incident.evidence);
  console.log(name.padEnd(26) + (alert ? drillTitle(alert) + ' at #' + alert.detectedSeq
    : 'No alert in this window'));
  if (alert) console.log('  ' + alert.evidence);
}
if (smoke === null) console.log('  The second reading is unknown. This is insufficient evidence for an all-clear.');
console.log('\nSaved smoke rehearsal | Virtual LAN, internet blocked on the clients');
console.log('Incident ' + incident.id);
console.log('Change to decision: ' + records[0].detectionDelayMs / 1000 + ' simulated seconds');
for (const row of records)
  console.log(row.display + ' render acknowledgement: ' + row.roundTripMs!.toFixed(1) + ' ms round trip');
console.log('Android caught up from #' + receipt.before + ' to #' + receipt.restored + '.');
console.log('One synced incident after two restarts. One sound record. Two fictional contacts.');
console.log('These receipts belong to the saved drill only. No physical sensor or responder was tested.');
