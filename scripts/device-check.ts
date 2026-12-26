import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { testService } from './test-service';
import { testRemote } from './test-remote';
import { checkEntries } from './entry-check';
import { exportDelivery } from './delivery';
import type { Delivery, Snapshot } from '@relay/core';
const offline = process.argv.includes('--offline');
const poses = process.argv.includes('--poses');
const handsOn = process.argv.includes('--hands');
const freshStart = process.argv.includes('--fresh');
const appearance = offline && process.argv.includes('--appearance');
const profile =
  process.argv.includes('--profile') &&
  process.argv.includes('--replay-latest');
const profileLabel = process.env.RELAY_PROFILE_LABEL ?? '';
if (profile && !/^[a-zA-Z0-9-]{0,48}$/.test(profileLabel))
  throw new Error('Use a short, alphanumeric profile label.');
const evidence = handsOn ? '.relay-cache/hands-android' : poses
  ? 'evidence/poses'
  : freshStart
    ? 'evidence/fresh'
    : profile
      ? 'evidence/profile' + (profileLabel ? '-' + profileLabel : '')
      : offline
        ? 'evidence/offline'
        : 'evidence';
const run = promisify(execFile);
const adb = join(
  process.env.ANDROID_HOME ?? '.relay-cache/android-sdk',
  'platform-tools/adb.exe',
);
const serial = process.env.RELAY_EMULATOR ?? 'emulator-5580';
if (!/^emulator-\d+$/.test(serial))
  throw new Error('The automated rehearsal requires an emulator serial.');
async function device(...args: string[]) {
  return (
    await run(adb, ['-s', serial, ...args], {
      timeout: 35000,
      maxBuffer: 4 * 1024 * 1024,
    })
  ).stdout.trim();
}
async function tree() {
  // Android can return exit code 0 without producing a tree during activity transitions.
  const path = '/data/local/tmp/relay-view.xml';
  for (let attempt = 0; attempt < 4; attempt++) {
    const result = await device('shell', 'uiautomator', 'dump', path);
    if (result.includes('dumped to:')) return device('shell', 'cat', path);
    await delay(500);
  }
  throw new Error('Android did not expose a stable accessibility tree');
}
async function tap(label: string) {
  for (let n = 0; n < 8; n++) {
    const xml = await tree();
    const nodes = xml.match(/<node\b[^>]+>/g) ?? [];
    const node =
      nodes.find((s) => s.includes('content-desc="' + label + '"')) ??
      nodes.find((s) => s.includes('text="' + label + '"'));
    const m = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if (m) {
      await device(
        'shell',
        'input',
        'tap',
        String((+m[1] + +m[3]) >> 1),
        String((+m[2] + +m[4]) >> 1),
      );
      return;
    }
    await delay(400);
  }
  throw new Error('Could not find Android control: ' + label);
}
async function capture(name: string) {
  const result = await run(adb, ['-s', serial, 'exec-out', 'screencap', '-p'], {
    encoding: 'buffer',
    maxBuffer: 8 * 1024 * 1024,
  });
  await writeFile(evidence + '/' + name + '.png', result.stdout);
}
async function frameStats(phase: string) {
  if (!profile) return;
  const raw = await device('shell', 'dumpsys', 'gfxinfo', 'org.relayhome.demo');
  const end = raw.indexOf('HISTOGRAM:');
  if (end < 0 || !raw.includes('Total frames rendered:'))
    throw new Error('No Android frame statistics');
  const summary = raw.slice(0, end).trim();
  await writeFile(evidence + '/' + phase + '.txt', summary + '\n');
  console.log(
    phase,
    summary
      .split(/\r?\n/)
      .filter((s) => /^(Total frames|Janky frames:|95th percentile:)/.test(s))
      .join(' · '),
  );
  // Reset only this app's graphics counters between measured phases.
  await device('shell', 'dumpsys', 'gfxinfo', 'org.relayhome.demo', 'reset');
}
// These rules last only for this rehearsal on the dedicated AOSP guest.
// No change to Windows routing, the firewall or any physical device.
const restrictions: string[] = [];
async function restrict(family: string, pref: number, selector: string) {
  if (serial !== 'emulator-5580')
    throw new Error('Use RelayHome35 on port 5580');
  const ip = 'ip ' + family + ' rule';
  expect(await device('shell', ip + ' show')).not.toContain(pref + ':');
  const args = ' pref ' + pref + ' ' + selector + ' unreachable';
  await device('shell', 'su 0 ' + ip + ' add' + args);
  restrictions.push('su 0 ' + ip + ' del' + args);
}
async function restore() {
  await device('shell', restrictions.at(-1)!);
  restrictions.pop();
}
async function lastSaved(): Promise<Snapshot> {
  return JSON.parse(
    await device(
      'shell',
      'run-as org.relayhome.demo sqlite3 databases/resident.db "select snapshot from runs order by updated desc limit 1;"',
    ),
  );
}
async function installedDigest() {
  const path = (await device('shell', 'pm path org.relayhome.demo')).replace(
    /^package:/,
    '',
  );
  expect(path).toMatch(/^\/data\/app\/[\w~+.=/-]+\/base\.apk$/);
  const digest = (await device('shell', 'sha256sum', path)).split(/\s/)[0];
  expect(digest).toMatch(/^[a-f0-9]{64}$/);
  return digest;
}
async function check() {
  const avdName = (await device('emu', 'avd', 'name')).split(/[\r\n]/)[0];
  if (avdName !== 'RelayHome35')
    throw new Error('Select the dedicated RelayHome35 AVD.');
  if ((await device('shell', 'getprop', 'sys.boot_completed')) !== '1')
    throw new Error('Boot the Relay Home emulator first.');
  const size = await device('shell', 'wm', 'size');
  const matches = [...size.matchAll(/(\d+)x(\d+)/g)];
  const [w, h] = matches.at(-1)!.slice(1).map(Number);
  if (freshStart) {
    expect(serial).toBe('emulator-5580');
    const packageName = 'org.relayhome.demo';
    const installed = () =>
      device('shell', 'pm list packages -u ' + packageName);
    expect(await installed(), 'Select a newly created AVD profile').toBe('');
    expect(await device('reverse', '--list')).not.toContain('tcp:8081');
    const apk =
      process.env.RELAY_APK ?? 'deliverables/android/RelayHome-1.0-demo.apk';
    const sha256 = createHash('sha256')
      .update(await readFile(apk))
      .digest('hex');
    expect(await device('install', apk)).toContain('Success');
    expect(await installed()).toBe('package:' + packageName);
    expect(await installedDigest()).toBe(sha256);
    await device(
      'shell',
      'am',
      'start',
      '-W',
      '-n',
      packageName + '/.MainActivity',
    );
    await expect.poll(tree,{timeout:45000}).toMatch(/Open simulation|Pair resident device/);
    const securityStart=(await tree()).includes('Open simulation');
    if (securityStart) await tap('Open simulation');
    await expect
      .poll(tree, { timeout: 45000 })
      .toContain('Pair resident device');
    const xml = await tree();
    for (const label of [
      'Simulation',
      'Laptop endpoint',
      'http://10.0.2.2:4317',
      'Viewer code',
      'Pair device',
    ])
      expect(xml.includes(label), label).toBe(true);
    expect(xml.includes('Home overview')).toBe(false);
    await mkdir(evidence, { recursive: true });
    await capture('android-first-launch');
    const result = {
      sha256,
      serial,
      size,
      android: await device('shell', 'getprop', 'ro.build.version.release'),
      abi: await device('shell', 'getprop', 'ro.product.cpu.abi'),
      installedBefore: false,
      metroReverse: false,
      firstScreen: securityStart?'Security home':'Pair resident device',
    };
    await writeFile(
      evidence + '/install.json',
      JSON.stringify(result, null, 2) + '\n',
    );
    console.log('PASS · clean standalone install', result);
    return;
  }
  async function bothSizes(state: string) {
    expect(serial).toBe('emulator-5580');
    expect([w, h]).toEqual([720, 1600]);
    expect(await device('shell', 'wm', 'density')).toContain('320');
    await delay(450);
    await capture('android-360-' + state);
    try {
      await device('shell', 'wm', 'size', '824x1830');
      await delay(1150);
      expect(await device('shell', 'wm', 'size')).toContain('824x1830');
      await capture('android-412-' + state);
    } finally {
      await device('shell', 'wm', 'size', '720x1600');
      await delay(950);
    }
  }
  const swipe = (up = true) =>
    device(
      'shell',
      'input',
      'swipe',
      String(w >> 1),
      String(Math.floor((up ? 0.8 : 0.25) * h)),
      String(w >> 1),
      String(Math.floor((up ? 0.25 : 0.8) * h)),
      '350',
    );

  async function verifyReplay(
    runId: string,
    incident: string,
    detection: number,
  ) {
    const soundRecords = () =>
      device(
        'shell',
        'run-as org.relayhome.demo sqlite3 databases/resident.db "select id from sounds order by id;"',
      );
    const soundsBefore = await soundRecords();
    const original = await lastSaved();
    expect(original.runId).toBe(runId);
    await device('shell', 'am', 'force-stop', 'org.relayhome.demo');
    await device(
      'shell',
      'am',
      'start',
      '-n',
      'org.relayhome.demo/.MainActivity',
    );
    await expect.poll(tree,{timeout:45000}).toMatch(/Open simulation|Pair resident device/);
    if ((await tree()).includes('Open simulation')) await tap('Open simulation');
    await expect.poll(tree, { timeout: 30000 }).toContain('Disconnected');
    await frameStats('cold-start');
    if (appearance) await expect.poll(tree).toContain('="Light"');
    await swipe();
    await swipe();
    await expect.poll(tree, { timeout: 30000 }).toContain(incident);
    await capture('android-cached');
    await swipe(false);
    if (!(await tree()).includes('Incidents')) await swipe(false);
    await tap('Incidents');
    if (!(await tree()).includes(runId)) await swipe();
    await tap(runId + ' · 1 incidents');
    await swipe();
    if (!(await tree()).includes('Previous')) {
      await device(
        'shell',
        'input',
        'swipe',
        String(w >> 1),
        String(Math.floor(0.32 * h)),
        String(w >> 1),
        String(Math.floor(0.55 * h)),
        '500',
      );
    }
    await expect.poll(tree, { timeout: 30000 }).toContain('Silent replay');
    await frameStats('open-history');
    // A slow browser may have paused one or more samples after detection.
    const cursor = Number(
      (await tree()).match(/Silent replay · Observation (\d+)/)?.[1],
    );
    expect(cursor).toBeGreaterThanOrEqual(detection);
    for (let at = cursor; at >= detection; at--) await tap('Previous');
    await expect
      .poll(
        async () =>
          (await tree()).includes(
            'Silent replay · Observation ' + (detection - 1) + ' ·',
          ),
        { timeout: 30000 },
      )
      .toBe(true);
    await expect.poll(tree, { timeout: 30000 }).not.toContain(incident);
    expect((await tree()).includes('Drill · Simulated call')).toBe(false);
    await tap('Next');
    await swipe();
    await expect.poll(tree, { timeout: 30000 }).toContain(incident);
    await capture('android-replay');
    if (appearance) {
      await swipe(false);
      await swipe(false);
      await expect.poll(tree, { timeout: 20000 }).toContain('Saved run');
      await bothSizes('dark-replay');
      await tap('Light');
      await bothSizes('light-replay');
      await tap('Dark');
      await swipe();
    }
    for (let n = detection; n < cursor; n++) await tap('Next');
    await swipe();
    await tap('Event timeline');
    await swipe();
    const timeline = await tree();
    expect(timeline.includes('First reading in the alert sequence')).toBe(true);
    expect(timeline.includes('Drill ended')).toBe(true);
    await capture('android-timeline');
    await tap(detection - 2 + ' s · First reading in the alert sequence');
    await swipe();
    const prior = await tree();
    expect(prior.includes(incident)).toBe(false);
    expect(prior.includes('Drill · Simulated call')).toBe(false);
    expect(prior.includes('Observation window opened')).toBe(true);
    await frameStats('replay-cursor');
    expect(await soundRecords()).toBe(soundsBefore);
    expect(await lastSaved()).toEqual(original);
    console.log(
      'PASS • Android ' +
        (await device('shell', 'getprop', 'ro.build.version.release')) +
        ' • ' +
        size +
        ' • native cached render • run ' +
        runId +
        ' • cached incident ' +
        incident,
    );
  }
  if (process.argv.includes('--replay-latest')) {
    await mkdir(evidence, { recursive: !profile || !profileLabel });
    const saved = await lastSaved();
    expect(saved.status).toBe('ended');
    expect(saved.incidents).toHaveLength(1);
    const i = saved.incidents[0];
    expect(i.kind).toBe('smoke');
    await verifyReplay(saved.runId, i.id, i.detectedSeq);
    return;
  }
  if (offline && process.env.RELAY_USB === '1')
    throw new Error('Unset RELAY_USB for virtual LAN');
  const apkSha256 = await installedDigest();
  const remote = offline ? await testRemote() : undefined;
  const host = await testService(1000, 4317, remote?.config).catch(
    async (err) => {
      await remote?.close();
      throw err;
    },
  );
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-swiftshader',
      ...(offline
        ? ['--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=127.0.0.1']
        : []),
    ],
  });
  let closed = false;
  let reversed = false;
  try {
    if (process.env.RELAY_USB === '1') {
      await device('reverse', '--no-rebind', 'tcp:4317', 'tcp:4317');
      reversed = true;
      const health = await device(
        'shell',
        String.raw`(printf 'GET /health HTTP/1.0\r\nHost: localhost\r\n\r\n'; sleep 2) | nc -q 3 -w 5 127.0.0.1 4317`,
      );
      expect(health).toContain('"status":"ready"');
      console.log('Verified device loopback health via adb reverse');
    }
    await mkdir(evidence, { recursive: true });
    await device('shell', 'am', 'force-stop', 'org.relayhome.demo');
    await device(
      'shell',
      'am',
      'start',
      '-n',
      'org.relayhome.demo/.MainActivity',
    );
    await expect.poll(tree,{timeout:45000}).toMatch(/Open simulation|Pair resident device/);
    if ((await tree()).includes('Open simulation')) await tap('Open simulation');
    if (reversed) {
      await tap('Laptop endpoint');
      await device(
        'shell',
        'input keyevent KEYCODE_MOVE_END; input keyevent ' +
          Array(30).fill('KEYCODE_DEL').join(' '),
      );
      await device('shell', 'input', 'text', 'http://127.0.0.1:4317');
      expect((await tree()).includes('http://127.0.0.1:4317')).toBe(true);
    }
    await tap('Viewer code');
    await device('shell', 'input', 'text', host.code('viewer'));
    const keyboard = await device('shell', 'dumpsys', 'input_method');
    if (/mInputShown=true|isInputViewShown=true/.test(keyboard)) {
      await device('shell', 'input', 'keyevent', '4');
    }
    await tap('Pair device');
    // A new viewer code supersedes a pending one. Confirm the Android socket
    // through the examiner before requesting a second viewer code.
    const viewer = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      }),
      exam = await browser.newPage();
    for (const [page, role] of [
      [exam, 'examiner'],
      [viewer, 'viewer'],
    ] as const) {
      await page.goto(host.url + (role === 'viewer' ? '/' : '/examiner'));
      await page.getByLabel('Pairing code').fill(host.code(role));
      await page.getByRole('button', { name: 'Pair device' }).click();
      if (role === 'examiner') {
        await expect(exam.getByText('Android app · sound off')).toBeVisible({
          timeout: 30000,
        });
      }
    }
    await expect(viewer.locator('aside > code')).toBeVisible({ timeout: 30000 });
    const auth = await fetch(host.url + '/api/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'viewer', code: host.code('viewer') }),
    });
    const { token } = await auth.json();
    const records: (Delivery & { trial: string })[] = [];
    async function trace(trial: string, incident: string) {
      const runId = await viewer.locator('aside > code').innerText();
      const resp = await fetch(host.url + '/api/traces/' + runId, {
        headers: { Authorization: 'Bearer ' + token },
      });
      expect(resp.status).toBe(200);
      const rows: Delivery[] = await resp.json();
      expect(rows.map((r) => r.display).sort()).toEqual([
        'Android app',
        'Web dashboard',
      ]);
      for (const row of rows) {
        expect(row.incidentId).toBe(incident);
        records.push({ ...row, trial });
      }
      if (offline) {
        expect(rows.every((r) => r.roundTripMs !== null)).toBe(true);
        return;
      }
      console.log(
        'Verified delivery pair',
        records.length / 2,
        trial,
        incident,
      );
    }
    if (handsOn) {
      const shipped = await readFile('deliverables/android/RelayHome-1.0-demo.apk');
      expect(apkSha256).toBe(createHash('sha256').update(shipped).digest('hex'));
      const press = (name: string) =>
        exam.getByRole('button', { name, exact: true }).click();
      await exam.getByRole('link', { name: /Hands-on demo/ }).click();
      await press('Start demo');
      await expect(exam.getByText('Waiting for you')).toBeVisible({ timeout: 20000 });
      const runId = await viewer.locator('aside > code').innerText();
      await expect.poll(lastSaved, { timeout: 15000 }).toMatchObject({
        runId, status: 'paused', incidents: [],
      });
      expect((await lastSaved()).samples.at(-1)).toMatchObject({ seq: 8, smokeIndex: 45 });
      await press('Increase smoke index');
      await press('Send reading · 45');
      await expect(exam.locator('.demo-receipts b')).toHaveText([/ms/, /ms/], { timeout: 20000 });
      await expect(exam.getByRole('button', { name: 'Watch recovery' })).toBeVisible({ timeout: 10000 });
      const incident = await viewer.locator('.incident code').innerText();
      const alert = { id: incident, kind: 'smoke', detectedSeq: 9 };
      await expect.poll(lastSaved, { timeout: 15000 }).toMatchObject({
        runId, status: 'paused', incidents: [alert],
      });
      await trace('hands-on-smoke-45', incident);
      expect(records.every(row => row.roundTripMs !== null)).toBe(true);
      await swipe();
      await expect.poll(tree, { timeout: 30000 }).toContain(incident);
      await capture('android-smoke');
      await viewer.screenshot({path: evidence + '/resident.png', fullPage: true});
      await exam.screenshot({path: evidence + '/examiner.png', fullPage: true});
      await press('Watch recovery');
      await expect.poll(lastSaved, { timeout: 30000 }).toMatchObject({
        runId, status: 'ended', incidents: [alert],
      });
      await expect(exam.getByText(/Recovered at/)).toBeVisible();
      await writeFile(evidence + '/receipt.json', JSON.stringify({
        runId, apkSha256, browser: browser.version(), size, records,
      }, null, 2));
      console.log('PASS | Live examiner choice, web and Android render, matching incident and recovery');
      return;
    }
    if (poses) {
      expect(serial).toBe('emulator-5580');
      const act = (name: string) =>
        exam.getByRole('button', { name, exact: true }).click();
      const reports = [];
      const original = await device(
        'shell',
        'settings get global transition_animation_scale',
      );
      expect(original).toMatch(/^(null|\d+(\.\d+)?)$/);
      try {
        // Compare identical sensor paths with and without the guest's reduced-motion preference.
        for (const [trial, pose, reduce] of [
          ['sit-down', 'Seated', false],
          ['sit-down', 'Seated', true],
          ['fall-motion', 'Horizontal', true],
        ] as const) {
          await device(
            'shell',
            'settings put global transition_animation_scale ' +
              (reduce ? '0' : '1'),
          );
          await exam.getByLabel('Private trial').selectOption(trial);
          await act('Start');
          await expect(
            exam.getByText(/running · [12] observations/),
          ).toBeVisible({ timeout: 10000 });
          await device('shell', 'dumpsys gfxinfo org.relayhome.demo reset');
          await expect(
            exam.getByText(/running · [78] observations/),
          ).toBeVisible({ timeout: 12000 });
          const gfx = await device(
            'shell',
            'dumpsys gfxinfo org.relayhome.demo',
          );
          const frames = Number(gfx.match(/Total frames rendered: (\d+)/)?.[1]);
          expect(frames).toBeGreaterThan(0);
          if (pose === 'Horizontal')
            await expect(viewer.locator('.incident code')).toBeVisible({
              timeout: 10000,
            });
          await act('Pause');
          await expect(viewer.locator('.status')).toHaveText('paused');
          await expect(
            viewer.locator('[data-pose="' + pose + '"]'),
          ).toHaveCount(1);
          const snapshot = await lastSaved();
          const runId = await viewer.locator('aside > code').innerText();
          expect(snapshot.runId).toBe(runId);
          expect(snapshot.samples.at(-1)?.activity?.posture).toBe(pose);
          expect(snapshot.incidents).toHaveLength(pose === 'Seated' ? 0 : 1);
          if (snapshot.incidents.length)
            await expect(viewer.locator('.incident code')).toHaveText(
              snapshot.incidents[0].id,
            );
          await capture('android-' + pose + (reduce ? '-reduced' : ''));
          const status = { runId, pose, reduce, frames };
          reports.push(status);
          console.log(status);
          await act('End');
          await expect(viewer.locator('.status')).toHaveText('ended');
        }
      } finally {
        await device(
          'shell',
          original === 'null'
            ? 'settings delete global transition_animation_scale'
            : 'settings put global transition_animation_scale ' + original,
        );
        expect(
          await device(
            'shell',
            'settings get global transition_animation_scale',
          ),
        ).toBe(original);
      }
      await writeFile(
        evidence + '/motion.json',
        JSON.stringify(reports, null, 2),
      );
      expect(reports[0].frames).toBeGreaterThan(reports[1].frames);
      await tap('Incidents');
      const rows = await tree();
      expect(rows.includes(reports[2].runId)).toBe(true);
      if (rows.includes('Show earlier runs')) {
        await tap('Show earlier runs');
        const more = await tree();
        expect(more).toContain(reports[2].runId);
        expect(more.match(/ · \d+ incidents/g)!.length).toBeGreaterThan(
          rows.match(/ · \d+ incidents/g)!.length,
        );
      }
      await capture('android-history');
      console.log('PASS · observed poses, motion preference and history');
      return;
    }
    await checkEntries(
      viewer,
      exam,
      async (title, explanation, id, trial) => {
        await expect
          .poll(async () => (await tree()).includes(title), { timeout: 30000 })
          .toBe(true);
        await swipe();
        const xml = await tree();
        const model = await viewer.locator('.entry p').nth(1).innerText();
        for (const expected of [id, title, explanation, model, 'Log-odds'])
          expect(xml.includes(expected), expected).toBe(true);
        await capture('android-' + trial);
        await swipe(false);
      },
      evidence,
    );
    // Check each additional emergency and its persisted fictional contacts on the native screen.
    for (const trial of offline
      ? []
      : [
          'kitchen-fire',
          'lpg-rise',
          'entry-item-loss',
          'voltage-swing',
          'sustained-load',
          'short-circuit',
          'distress-signal',
          'fall-motion',
          'kitchen-smoke',
          'kitchen-smoke',
        ]) {
      await exam.getByLabel('Private trial').selectOption(trial);
      await exam.getByRole('button', { name: 'Start', exact: true }).click();
      await expect(viewer.locator('.incident code')).toBeVisible({
        timeout: 30000,
      });
      await exam.getByRole('button', { name: 'Pause', exact: true }).click();
      const id = await viewer.locator('.incident code').innerText();
      const label = await viewer.locator('.incident b').innerText();
      if (
        ['voltage-swing', 'sustained-load', 'short-circuit'].includes(trial)
      ) {
        await expect(viewer.getByText('paused', { exact: true })).toBeVisible();
        const summary = await viewer.locator('.power-details b').innerText();
        await tap('Power flow');
        await expect
          .poll(async () => (await tree()).includes(summary), {
            timeout: 20000,
          })
          .toBe(true);
        if (trial === 'short-circuit')
          expect(summary).toBe('No supply · 0.00 A · 0 W');
        await capture('android-power-' + trial);
        await tap('Hide power');
      }
      await swipe();
      const xml = await tree();
      for (const expected of [
        label,
        id,
        'Drill · Family inbox · Mira',
        'Drill · Simulated call · Dev',
      ]) {
        expect(xml.includes(expected), expected).toBe(true);
      }
      await capture('android-' + trial);
      await trace(trial, id);
      await swipe(false);
      await exam.getByRole('button', { name: 'End', exact: true }).click();
      await expect(viewer.locator('.status')).toHaveText('ended');
    }
    const synced = async () =>
      (
        await fetch(host.url + '/api/synced', {
          headers: { Authorization: 'Bearer ' + token },
        })
      ).json();
    if (remote) {
      await expect
        .poll(async () => (await synced()).runs?.length, { timeout: 15000 })
        .toBe(2);
      await remote.stop();
      expect(await device('reverse', '--list')).not.toContain('tcp:4317');
      await restrict('-4', 8261, 'not to 10.0.2.0/24');
      await restrict('-6', 8262, 'from all');
      const route = await device('shell', 'ip route get 10.0.2.2');
      expect(route).toMatch(/dev (wlan0|eth0)/);
      for (const dst of ['192.0.2.1', '2001:db8::1']) {
        expect(
          await device('shell', 'ip route get ' + dst + ' 2>&1 || true'),
        ).toContain('unreachable');
      }
      console.log('Guest WAN unreachable, LAN route', route);
    }
    await exam.getByLabel('Private trial').selectOption('kitchen-smoke');
    // Pause on a shared ordinary prefix so UIAutomator can obtain an idle tree.
    await exam.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(exam.getByText(/running · [1-4] observations/)).toBeVisible({
      timeout: 15000,
    });
    await exam.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(viewer.getByText('paused', { exact: true })).toBeVisible();
    const initialId = await viewer.locator('aside > code').innerText();
    await expect.poll(tree, { timeout: 30000 }).toContain('Home overview');
    await capture('android-normal');
    if (appearance) {
      if ((await tree()).includes('="Light"')) await tap('Light');
      await bothSizes('light-normal');
      await tap('Dark');
      await expect.poll(tree).toContain('="Light"');
      await bothSizes('dark-normal');
    }
    await tap('Zoom to room');
    await tap('Full home');
    await swipe();
    await expect.poll(tree, { timeout: 30000 }).toContain(initialId);
    await tap('Alert sound');
    await expect(exam.getByText('Android app · sound on')).toBeVisible();
    await viewer.getByRole('button', { name: 'Alert sound off' }).click();
    await expect(exam.getByText('Web dashboard · sound on')).toBeVisible();
    const recording = offline
      ? false
      : run(
          adb,
          [
            '-s',
            serial,
            'shell',
            'screenrecord',
            '--time-limit',
            '25',
            '--bit-rate',
            '2500000',
            '/data/local/tmp/relay-kitchen.mp4',
          ],
          { timeout: 35000 },
        ).then(
          () => true,
          () => false,
        );
    await exam.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(viewer.getByText('Elevated smoke index')).toBeVisible({
      timeout: 30000,
    });
    await exam.getByRole('button', { name: 'Pause', exact: true }).click();
    const incident = await viewer.locator('.incident code').innerText();
    const detection = Number(
      (await viewer.locator('.incident').innerText()).match(
        /Observation (\d+)/,
      )?.[1],
    );
    expect(detection).toBeGreaterThan(1);
    const runId = await viewer.locator('aside > code').innerText();
    expect(runId).toBe(initialId);
    await viewer.screenshot({
      path: evidence + '/shared-web.png',
      fullPage: true,
    });
    await exam.screenshot({ path: evidence + '/shared-examiner.png' });
    await swipe();
    await expect.poll(tree, { timeout: 30000 }).toContain(incident);
    await expect.poll(tree, { timeout: 30000 }).toContain(runId);
    const alertTree = await tree();
    expect(alertTree.includes('Drill · Family inbox · Mira · Delivered')).toBe(
      true,
    );
    expect(alertTree.includes('Drill · Simulated call · Dev · Ringing')).toBe(
      true,
    );
    await capture('android-smoke');
    await trace('kitchen-smoke', incident);
    const tones = await device(
      'shell',
      'run-as org.relayhome.demo sqlite3 databases/resident.db "select id from sounds;"',
    );
    expect(tones.split(/\r?\n/).filter((id) => id === incident)).toHaveLength(
      1,
    );
    if (offline) {
      const before = await lastSaved();
      expect(before.runId).toBe(runId);
      expect(before.status).toBe('paused');
      console.log('Shared smoke incident', incident, 'isolating phone');
      if (appearance) {
        await swipe(false);
        await swipe(false);
        await expect.poll(tree).toContain('Drill · Kitchen smoke');
        await bothSizes('dark-alert');
        await tap('Light');
        await bothSizes('light-alert');
        await tap('Dark');
      }
      await restrict('-4', 8260, 'to 10.0.2.2/32');
      await swipe(false);
      if (!(await tree()).includes('Home overview')) await swipe(false);
      await expect
        .poll(tree, { timeout: 75000 })
        .toContain('Disconnected · last reading');
      await capture('android-disconnected');
      if (appearance) {
        await bothSizes('dark-disconnected');
        await tap('Light');
        await bothSizes('light-disconnected');
        await tap('Dark');
      }
      await tap('Incidents');
      await expect.poll(tree).toContain(runId);
      await capture('android-history');
      await tap('Home');
      await exam.getByRole('button', { name: 'Resume', exact: true }).click();
      await delay(2100);
      await exam.getByRole('button', { name: 'Pause', exact: true }).click();
      expect(await lastSaved()).toEqual(before);
      const fresh: Snapshot = await (
        await fetch(host.url + '/api/snapshot', {
          headers: { Authorization: 'Bearer ' + token },
        })
      ).json();
      expect(fresh.samples.length).toBeGreaterThan(before.samples.length);
      await restore();
      await expect(exam.getByText('Android app · sound on')).toBeVisible({
        timeout: 30000,
      });
      await expect.poll(lastSaved, { timeout: 15000 }).toEqual(fresh);
      expect(fresh.incidents).toHaveLength(1);
      expect(fresh.incidents[0].contacts).toHaveLength(2);
      expect(fresh.incidents[0].id).toBe(incident);
      const sounds = await device(
        'shell',
        'run-as org.relayhome.demo sqlite3 databases/resident.db "select id from sounds;"',
      );
      expect(sounds).toBe(tones);
      await capture('android-reconnected');
      await writeFile(
        evidence + '/reconnect.json',
        JSON.stringify(
          {
            transport:
              'AOSP virtual LAN 10.0.2.2, guest WAN blocked, Chrome loopback only',
            browser: browser.version(),
            apkSha256,
            runId,
            incident,
            records,
            before: before.samples.length,
            restored: fresh.samples.length,
            contacts: fresh.incidents[0].contacts,
            soundRows: 1,
          },
          null,
          2,
        ),
      );
      console.log(
        'Reconnected from',
        before.samples.length,
        'to',
        fresh.samples.length,
      );
    }
    if (await recording)
      await device(
        'pull',
        '/data/local/tmp/relay-kitchen.mp4',
        'evidence/android-kitchen.mp4',
      );
    await exam.getByRole('button', { name: 'End', exact: true }).click();
    await expect(exam.getByRole('button', { name: 'Reveal' })).toBeEnabled();
    if (remote) {
      await viewer.getByRole('button', { name: 'Run history' }).click();
      await expect(viewer.locator('.synced')).toContainText(
        'History service unavailable · 1 queued',
        { timeout: 15000 },
      );
      await viewer.screenshot({
        path: evidence + '/web-queued.png',
        fullPage: true,
      });
      while (restrictions.length) await restore();
      await remote.start();
      await expect(viewer.locator('.synced')).toContainText(
        'Connected to history service · 0 queued',
        { timeout: 30000 },
      );
      const copy = viewer.locator('.synced button').filter({ hasText: runId });
      await expect(copy).toHaveCount(1);
      const first = await synced();
      expect(first.runs).toHaveLength(3);
      for (let n = 0; n < 2; n++) {
        await remote.stop();
        await remote.start();
        expect(await synced()).toEqual(first);
      }
      await viewer.screenshot({
        path: evidence + '/web-synced.png',
        fullPage: true,
      });
      await copy.click();
      await expect(viewer.locator('.status')).toHaveText('Replay');
      await viewer.getByRole('slider').press('End');
      await expect(viewer.locator('.incident code')).toHaveText(incident);
      const replay = await lastSaved();
      const received = await fetch(host.url + '/api/synced/' + runId, {
        headers: { Authorization: 'Bearer ' + token },
      });
      expect(received.status).toBe(200);
      expect(replay.status).toBe('ended');
      expect(await received.json()).toEqual(replay);
      await writeFile(evidence + '/replay.json', JSON.stringify(replay));
      await writeFile(
        evidence + '/sync.json',
        JSON.stringify(
          {
            receiver: 'local second process',
            runId,
            incident,
            queuedDuringOutage: 1,
            restartsAfterSync: 2,
            ...first,
          },
          null,
          2,
        ),
      );
      console.log(
        'Verified queued run, synced replay and repeated history restarts',
      );
    }
    await viewer.close();
    await expect(exam.getByText('Web dashboard · sound on')).toHaveCount(0);
    await expect(exam.getByText('Android app · sound on')).toBeVisible();
    await host.close();
    closed = true;
    await verifyReplay(runId, incident, detection);
    expect(await installedDigest()).toBe(apkSha256);
    if (offline) {
      await writeFile(
        evidence + '/verified.json',
        JSON.stringify(
          {
            apkSha256,
            runId,
            incident,
            detection,
            appearance,
            cacheUnchanged: true,
            soundsUnchanged: true,
          },
          null,
          2,
        ) + '\n',
      );
    }
    if (!offline) {
      expect(new Set(records.map((r) => r.runId)).size).toBe(11);
      expect(records).toHaveLength(22);
      await exportDelivery(
        records,
        reversed
          ? 'ADB reverse · Android 15 emulator and Chrome'
          : 'Emulator host · Android 15 and Chrome',
        { apkSha256, browser: browser.version(), size },
      );
    }
  } finally {
    while (restrictions.length) await restore();
    if (reversed) await device('reverse', '--remove', 'tcp:4317');
    await browser.close();
    if (!closed) await host.close();
    await remote?.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
