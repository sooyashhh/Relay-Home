import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// report:freeze verifies report tables and prediction parity before this step.
const sources: Record<string, string> = {};
function read(path: string) {
  const bytes = readFileSync(path);
  sources[path] = createHash('sha256').update(bytes).digest('hex');
  return bytes;
}
const json = (path: string) => JSON.parse(read(path).toString('utf8'));
const apk = 'deliverables/android/RelayHome-1.0-demo.apk';
read(apk);
const sha256 = sources[apk];
const delivery = json('evidence/delivery.json');
assert.equal(
  delivery.environment?.apkSha256,
  sha256,
  'Run the complete 11-pair test:device on the packaged APK first.',
);
const fresh = json('evidence/fresh/install.json');
assert.equal(fresh.sha256, sha256);
assert.equal(fresh.installedBefore, false);
assert.equal(fresh.metroReverse, false);
assert.equal(fresh.firstScreen, 'Pair resident device');
const reconnect = json('evidence/offline/reconnect.json');
const verified = json('evidence/offline/verified.json');
assert.equal(reconnect.apkSha256, sha256);
assert.equal(verified.apkSha256, sha256);
assert.equal(verified.runId, reconnect.runId);
assert.equal(verified.incident, reconnect.incident);
assert.equal(verified.detection, reconnect.records[0].detectedSeq);
assert.equal(verified.appearance, true);
assert.equal(verified.cacheUnchanged, true);
assert.equal(verified.soundsUnchanged, true);
const sync = json('evidence/offline/sync.json');
assert.equal(sync.restartsAfterSync, 2);
assert.equal(sync.runId, verified.runId);
for (const path of [
  'evidence/offline/replay.json',
  'evidence/delivery.csv',
  'ml/artifacts/predictions.csv',
  'ml/artifacts/personalized.json',
  'ml/artifacts/withoutRoutine.json',
  'deliverables/report/preliminary-results.md',
])
  read(path);
function screenshot(path: string, width: number, height: number) {
  const bytes = read(path);
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', path);
  assert.deepEqual(
    [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
    [width, height],
    path,
  );
}
screenshot('evidence/fresh/android-first-launch.png', 720, 1600);
for (const state of ['normal', 'alert', 'disconnected', 'replay']) {
  for (const mode of ['dark', 'light']) {
    const suffix = '-' + mode + '-' + state + '.png';
    for (const [w, h] of [
      [1366, 768],
      [1920, 1080],
    ])
      screenshot('evidence/desktop/' + w + suffix, w, h);
    for (const [w, h] of [
      [360, 800],
      [412, 915],
    ])
      screenshot('evidence/offline/android-' + w + suffix, w * 2, h * 2);
  }
}
const body =
  JSON.stringify(
    {
      version: 'relay-home-results-v1',
      benchmark: json('ml/artifacts/results.json'),
      delivery,
      offline: {
        reconnect,
        verified,
        restartsAfterSync: sync.restartsAfterSync,
      },
      fresh,
      sources,
    },
    null,
    2,
  ) + '\n';
const file = 'deliverables/report/results-v1.json';
if (existsSync(file)) {
  assert.ok(
    readFileSync(file, 'utf8') === body,
    'Frozen results differ. Review changes before creating a new version.',
  );
} else {
  writeFileSync(file, body, { flag: 'wx' });
}
console.log('Verified frozen measurement inputs for APK', sha256);
