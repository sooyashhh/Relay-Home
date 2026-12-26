import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import type { Delivery } from '@relay/core';
import { summarize } from './delivery';
import { completed } from '../apps/server/src/sync';

const load = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const timing = load('evidence/delivery.json');
const results = load('ml/artifacts/results.json');
const rows: (Delivery & { trial: string })[] = timing.records;
const devices = ['Web dashboard', 'Android app'];
const runs = [...new Set(rows.map((r) => r.runId))];
assert.equal(
  runs.length,
  11,
  'Complete the full 11-run foreground rehearsal before regenerating tables',
);
assert.equal(rows.length, 2 * runs.length);
assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
for (const id of runs) {
  const pair = rows.filter((r) => r.runId === id);
  assert.deepEqual(pair.map((r) => r.display).sort(), [...devices].sort());
  assert.equal(pair[0].incidentId, pair[1].incidentId);
  assert.equal(pair[0].trial, pair[1].trial);
  for (const row of pair) {
    assert.equal(row.intervalMs, 1000);
    assert.equal(
      row.detectionDelayMs,
      1000 * (row.detectedSeq - row.firstChangeSeq),
    );
    assert.ok(row.roundTripMs === null || row.roundTripMs >= 0);
  }
}
const [head, ...raw] = readFileSync('evidence/delivery.csv', 'utf8')
  .trim()
  .split(/\r?\n/);
assert.equal(raw.length, rows.length);
for (const [i, row] of rows.entries())
  assert.equal(
    raw[i],
    head
      .split(',')
      .map((k) => row[k as keyof typeof row] ?? '')
      .join(','),
  );
const percent = (x: number | null) =>
  x === null ? 'Unavailable' : (100 * x).toFixed(1) + '%';
const ms = (x: number | null) => (x === null ? 'Unavailable' : x.toFixed(1));
const lines = [
  '# Relay Home | Preliminary results',
  '',
  '## Unusual entry classification',
  '',
  'The held-out split comprised ' +
    results.windows.test +
    ' trials from ' +
    results.subjects.test +
    ' synthetic households. ' +
    results.eligible +
    ' trials met the shared evidence requirement. Of these, ' +
    results.positive +
    ' were unusual (' +
    percent(results.prevalence) +
    '). Missing data excluded ' +
    results.excluded +
    ' trials, including ' +
    results.excludedPositives +
    ' unusual examples.',
  '',
  '| Detector | TP | TN | FP | FN | Accuracy | Precision | Recall | F1 |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
];
for (const [key, label] of [
  ['fixed', 'Fixed clock'],
  ['personalized', 'Household model'],
  ['withoutRoutine', 'Without routine features'],
]) {
  const m = results.metrics[key];
  lines.push(
    '| ' +
      [
        label,
        m.tp,
        m.tn,
        m.fp,
        m.fn,
        ...[m.accuracy, m.precision, m.recall, m.f1].map(percent),
      ].join(' | ') +
      ' |',
  );
}
const a = results.metrics.withoutRoutine;
if (a.tp + a.fp === results.eligible)
  lines.push(
    '',
    'The model without routine features flagged every eligible trial. Its high recall came with ' +
      a.fp +
      ' false alerts.',
  );
lines.push(
  '',
  'These figures measure synthetic entry timing. Emergency rules are evaluated separately. See [raw predictions](../../ml/artifacts/predictions.csv) and [experiment design](../../ml/README.md).',
  '',
  '## Foreground delivery',
  '',
  timing.connection +
    '. ' +
    timing.method +
    ' The same laptop hosted the server, browser and Android emulator. A render acknowledgement is a software signal. It does not establish physical display timing, sound audibility or emergency response.',
  '',
  '| Client | Trials | Attempts | Acknowledged | Missing | Median (ms) | p95 (ms) |',
  '|---|---|---:|---:|---:|---:|---:|',
);
for (const display of devices) {
  const subset = rows.filter((r) => r.display === display);
  const smoke = subset.filter((r) => r.trial === 'kitchen-smoke');
  assert.equal(smoke.length, 3);
  assert.deepEqual(timing.summary[devices.indexOf(display)], {
    display,
    all: summarize(subset),
    smoke: summarize(smoke),
  });
  for (const [name, list] of [
    ['All drills', subset],
    ['Smoke repeats', smoke],
  ] as const) {
    const s = summarize(list);
    lines.push(
      '| ' +
        [
          display,
          name,
          s.attempts,
          s.acknowledged,
          s.misses,
          ms(s.medianMs),
          ms(s.p95Ms),
        ].join(' | ') +
        ' |',
    );
  }
}
lines.push(
  '',
  'The smoke repeats are included in all drills. At these sample sizes the nearest-rank p95 is the largest observed value. The samples are too few for a stable estimate of tail latency.',
  '',
);
for (const display of devices) {
  const slowest = rows
    .filter((r) => r.display === display && r.roundTripMs !== null)
    .sort((a, b) => b.roundTripMs! - a.roundTripMs!)[0];
  if (slowest)
    lines.push(
      '- ' +
        display +
        ' took ' +
        ms(slowest.roundTripMs) +
        ' ms on its slowest acknowledged drill, ' +
        slowest.trial +
        ' (run `' +
        slowest.runId +
        '`).',
    );
}
lines.push(
  '',
  'All measured responses are included. The timestamps alone cannot isolate the cause of a slow acknowledgement.',
  '',
  '## Simulation clock',
  '',
  '| Trial | First observed change | Rule decision | Delay (s) | Repeats |',
  '|---|---:|---:|---:|---:|',
);
const first = rows.filter((r) => r.display === devices[0]);
for (const trial of new Set(first.map((r) => r.trial))) {
  const group = first.filter((r) => r.trial === trial);
  const r = group[0];
  assert.ok(
    group.every(
      (g) =>
        g.firstChangeSeq === r.firstChangeSeq &&
        g.detectedSeq === r.detectedSeq,
    ),
  );
  lines.push(
    '| ' +
      [
        trial,
        r.firstChangeSeq,
        r.detectedSeq,
        r.detectionDelayMs / 1000,
        group.length,
      ].join(' | ') +
      ' |',
  );
}
lines.push(
  '',
  'Observation 1 corresponds to zero simulation seconds. Delay is the difference between the first relevant observed change and rule detection. It excludes client delivery. [Raw delivery records](../../evidence/delivery.csv) contain the matching run and incident IDs.',
  '',
);
const replay = completed.parse(load('evidence/offline/replay.json'));
const reconnect = load('evidence/offline/reconnect.json');
const sync = load('evidence/offline/sync.json');
assert.equal(replay.incidents.length, 1);
const incident = replay.incidents[0];
for (const item of [sync, reconnect]) {
  assert.equal(item.runId, replay.runId);
  assert.equal(item.incident, incident.id);
}
assert.deepEqual(
  reconnect.records.map((d: Delivery) => d.display).sort(),
  [...devices].sort(),
);
for (const row of reconnect.records) {
  assert.equal(row.runId, replay.runId);
  assert.equal(row.incidentId, incident.id);
  assert.equal(row.detectedSeq, incident.detectedSeq);
  assert.ok(row.acknowledgedAt && row.roundTripMs !== null);
}
assert.deepEqual(reconnect.contacts, incident.contacts);
assert.equal(reconnect.contacts.length, 2);
assert.equal(reconnect.soundRows, 1);
assert.ok(reconnect.restored > reconnect.before);
assert.equal(reconnect.restored, replay.samples.length);
assert.equal(sync.queuedDuringOutage, 1);
assert.equal(sync.queued, 0);
assert.equal(
  sync.runs.filter((r: { runId: string }) => r.runId === replay.runId).length,
  1,
);
lines.push(
  '## Offline rehearsal',
  '',
  'The Android emulator and Chrome acknowledged smoke incident `' +
    incident.id +
    '` while the emulator could reach the laptop on its virtual subnet and the history service was stopped. After a separate loss of the laptop connection, Android caught up from observation ' +
    reconnect.before +
    ' to ' +
    reconnect.restored +
    '. Its cache held one incident, two fictional contact records and one sound record.',
  '',
  'One completed run waited in the outbox. The queue emptied after the local history process returned. The run appeared once after ' +
    sync.restartsAfterSync +
    ' additional restarts. This test used a virtual LAN and a second local process. Physical Wi-Fi and a hosted service remain untested.',
  '',
  '[Reconnection evidence](../../evidence/offline/reconnect.json) · [History records](../../evidence/offline/sync.json) · [Recorded replay](../../evidence/offline/replay.json)',
  '',
);
lines.push(
  '## Android replay rendering',
  '',
  'The same cached smoke recording was replayed on Android 15 at 360×800 dp. Each link opens an Android graphics summary for one phase. The app process restarted each time. The first test of the revised app followed an emulator reboot. Host load and available memory varied. These observations do not establish a rendering speedup.',
  '',
  '| Build and run | Phase | Frames | Missed deadlines | Frame time p95 (ms) |',
  '|---|---|---:|---:|---:|',
);
const profiles = [
  ['profile-before', 'Previous build'],
  ['profile-after-boot', 'Revised build after boot'],
  ['profile', 'Revised build repeat'],
];
for (const name of ['matched16', 'idle16']) {
  const dirs = ['candidate', 'reference'].map(
    (key) => 'profile-' + name + '-' + key,
  );
  const files = dirs.map((dir) => 'evidence/' + dir + '/build.json');
  if (!files.every(existsSync)) continue;
  const [a, b] = files.map(load);
  assert.equal(a.runId, b.runId);
  assert.equal(a.serial, b.serial);
  assert.notEqual(a.sha256, b.sha256);
  for (const [i, build] of [a, b].entries()) {
    const label =
      name +
      ' · ' +
      build.sha256.slice(0, 8) +
      ' · ' +
      Math.round(build.hostFreeKiB / 1024) +
      ' MiB free';
    profiles.push([dirs[i], '[' + label + '](../../' + files[i] + ')']);
  }
}
for (const [dir, build] of profiles) {
  for (const [base, phase] of [
    ['cold-start', 'Cold start'],
    ['open-history', 'Open history'],
    ['replay-cursor', 'Move replay cursor'],
  ]) {
    const path = 'evidence/' + dir + '/' + base + '.txt';
    const raw = readFileSync(path, 'utf8');
    const frames = Number(raw.match(/Total frames rendered: (\d+)/)?.[1]);
    const missed = Number(
      raw.match(/Number Frame deadline missed: (\d+)/)?.[1],
    );
    const p95 = Number(raw.match(/95th percentile: (\d+)ms/)?.[1]);
    assert.ok(frames > 0 && missed >= 0 && missed <= frames && p95 > 0, path);
    lines.push(
      '| ' +
        [
          build,
          '[' + phase + '](../../' + path + ')',
          frames,
          missed,
          p95,
        ].join(' | ') +
        ' |',
    );
  }
}
const motion = load('evidence/poses/motion.json');
const seated = motion.filter((r: { pose: string }) => r.pose === 'Seated');
assert.equal(seated.length, 2);
assert.deepEqual(
  seated.map((r: { reduce: boolean }) => r.reduce),
  [false, true],
);
lines.push(
  '',
  'Each named pair used one boot and the same saved run for both APKs. The first eight digits identify the APK hash. Available host memory was sampled before each test. Differences in host load and execution order limit these comparisons.',
  '',
  'The two seated trials produced ' +
    seated[0].frames +
    ' rendered frames with movement enabled and ' +
    seated[1].frames +
    ' with reduced motion. These counts include UI updates during the approach to the seat. Fewer frames are expected when interpolation is suppressed. See the [pose checks](../../evidence/poses/motion.json).',
  '',
  'Frame times describe local drawing. The earlier delivery measurements cover a separate run from server dispatch to client acknowledgement. They should be reported separately.',
  '',
);
mkdirSync('deliverables/report', { recursive: true });
writeFileSync('deliverables/report/preliminary-results.md', lines.join('\n'));
console.log(
  'Validated',
  runs.length,
  'paired runs and wrote preliminary tables.',
);
