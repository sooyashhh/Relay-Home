import { chromium, expect } from '@playwright/test';
import { testService } from './test-service';
import { loadEntryModel } from '../apps/server/src/entry-model';
import { checkEntries } from './entry-check';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import type { Role } from '@relay/core';

// Routine browser checks must preserve historical evidence and packaged art.
const output = process.argv.includes('--refresh-assets') ? '' : '.relay-cache/browser-check/';
const evidenceDir = output + 'evidence';
const assetDir = output + 'apps/android/assets';

async function check() {
  const host = await testService();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  let closed = false;
  try {
    const errors: string[] = [];
    async function open(role: Role) {
      const page = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(host.url + (role === 'examiner' ? '/examiner' : '/'));
      await page.getByLabel('Pairing code').fill(host.code(role));
      await page.getByRole('button', { name: 'Pair device' }).click();
      return page;
    }
    const resident = await open('viewer'),
      faculty = await open('examiner');
    const canvas = resident.locator('.plan canvas');
    await expect(canvas).toBeVisible();
    await expect(faculty.getByText('Web dashboard · sound off')).toBeVisible();
    await resident.getByRole('button', { name: 'Alert sound off' }).click();
    await expect(faculty.getByText('Web dashboard · sound on')).toBeVisible();
    await mkdir(evidenceDir, { recursive: true });
    await resident
      .getByRole('button', { name: 'Engineering', exact: true })
      .click();
    if (loadEntryModel(process.env.RELAY_ENTRY_MODEL)) {
      await expect(resident.locator('.metric-table tbody tr')).toHaveCount(3);
      const results = JSON.parse(
        readFileSync('ml/artifacts/results.json', 'utf8'),
      );
      for (const [i, method] of [
        'fixed',
        'personalized',
        'withoutRoutine',
      ].entries()) {
        const m = results.metrics[method];
        const scores = [m.accuracy, m.precision, m.recall, m.f1].map((value) =>
          value == null ? 'Unavailable' : (value * 100).toFixed(1) + '%',
        );
        await expect(
          resident.locator('.metric-table tbody tr').nth(i).locator('td'),
        ).toHaveText([m.tp, m.fn, m.fp, m.tn].map(String).concat(scores));
      }
      const cells = resident.locator('.metric-table button:enabled');
      for (const cell of await cells.all()) {
        await cell.click();
        await expect(
          resident.getByLabel('Held-out trial').locator('option'),
        ).toHaveCount(Number(await cell.innerText()));
      }
      await resident
        .getByRole('button', { name: /Household model · False alerts/ })
        .click();
      await resident.screenshot({
        path: evidenceDir + '/benchmark.png',
        fullPage: true,
      });
      await resident.getByRole('button', { name: 'Close engineering' }).click();
    } else {
      await expect(resident.getByRole('alert')).toContainText(
        'Benchmark unavailable',
      );
      await resident.getByRole('button', { name: 'Close engineering' }).click();
      await checkEntries(resident, faculty, undefined, evidenceDir);
      expect(errors).toEqual([]);
      console.log(
        'PASS • Rules only • no model score or benchmark • both entry trials',
      );
      return;
    }
    await resident.screenshot({ path: evidenceDir + '/resident-normal.png' });
    const theme = async (mode: 'light' | 'dark') => {
      await resident
        .getByRole('button', { name: 'Use ' + mode + ' theme' })
        .click();
      await expect(resident.locator('html')).toHaveAttribute(
        'data-theme',
        mode,
      );
    };
    const inspect = async (state: string, mode: 'light' | 'dark') => {
      if (!process.argv.includes('--appearance')) return;
      await mkdir(evidenceDir + '/desktop', { recursive: true });
      for (const [width, height] of [
        [1920, 1080],
        [1366, 768],
      ]) {
        await resident.setViewportSize({ width, height });
        await resident.evaluate(() => window.scrollTo(0, 0));
        await expect(resident.locator('html')).toHaveAttribute(
          'data-theme',
          mode,
        );
        await expect
          .poll(() =>
            resident.evaluate(() => document.documentElement.scrollWidth),
          )
          .toBe(width);
        await expect(canvas).toBeInViewport({ ratio: 0.95 });
        await resident.screenshot({
          path: evidenceDir + '/desktop/' + [width, mode, state].join('-') + '.png',
        });
      }
    };
    await inspect('normal', 'light');
    await theme('dark');
    await inspect('normal', 'dark');
    await resident.setViewportSize({ width: 1920, height: 1080 });
    await resident.screenshot({ path: evidenceDir + '/web-dark-normal.png' });
    await resident.setViewportSize({ width: 1366, height: 768 });
    // A fixed viewport maps scene bounds to native room touch targets.
    await resident.locator('.plan').evaluate((el) => {
      Object.assign((el as HTMLElement).style, {
        width: '1035px',
        height: '815px',
      });
    });
    await resident.waitForFunction(
      () => document.querySelector('canvas')?.width === 1035,
    );
    await mkdir(assetDir, { recursive: true });
    const rendered = () =>
      canvas.evaluate(
        (el) => (el as HTMLCanvasElement).toDataURL('image/png').split(',')[1],
      );
    const night = await rendered();
    await theme('light');
    const day = await rendered();
    expect(day === night).toBe(false);
    await writeFile(
      assetDir + '/apartment.png',
      Buffer.from(day, 'base64'),
    );
    await writeFile(
      assetDir + '/apartment-night.png',
      Buffer.from(night, 'base64'),
    );
    await resident
      .locator('.plan')
      .evaluate((el) => (el as HTMLElement).removeAttribute('style'));
    await checkEntries(resident, faculty, undefined, evidenceDir);
    await faculty.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(resident.getByText('Elevated smoke index')).toBeVisible({
      timeout: 30000,
    });
    await faculty.getByRole('button', { name: 'Pause', exact: true }).click();
    const incidentId = await resident.locator('.incident code').innerText();
    await resident.screenshot({ path: evidenceDir + '/resident-smoke.png' });
    await inspect('alert', 'light');
    await expect(resident.locator('.hob-effect.smoke')).toHaveCount(1);
    await expect(resident.locator('.hob-effect.moving')).toHaveCount(0);
    await theme('dark');
    await inspect('alert', 'dark');
    await resident.screenshot({
      path: evidenceDir + '/web-dark-smoke.png',
      fullPage: true,
    });
    await theme('light');
    await resident
      .getByRole('button', { name: 'Engineering', exact: true })
      .click();
    await expect(resident.locator('.trace')).toContainText(
      'ms render round trip',
      { timeout: 10000 },
    );
    await expect(resident.locator('.trace')).toContainText(
      'Simulated delay 3 s',
    );
    await resident
      .locator('.trace')
      .screenshot({ path: evidenceDir + '/web-trace.png' });
    await resident.getByRole('button', { name: 'Close engineering' }).click();
    await expect(
      faculty.getByRole('button', { name: 'Reveal' }),
    ).toBeDisabled();
    await faculty.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(faculty.getByRole('button', { name: 'Reveal' })).toBeEnabled({
      timeout: 25000,
    });
    await faculty.getByRole('button', { name: 'Reveal' }).click();
    await expect(faculty.getByRole('status')).toContainText('Rule alerted');
    await resident.getByRole('button', { name: 'Run history' }).click();
    await resident.locator('.history button').first().click();
    await expect(resident.getByText('Replay', { exact: true })).toBeVisible();
    await expect(resident.locator('.incident')).toHaveCount(0);
    await expect(resident.locator('.hob-effect')).toHaveCount(0);
    await resident.getByRole('slider').focus();
    await resident.keyboard.press('End');
    await expect(resident.locator('.incident code')).toHaveText(incidentId);
    await resident.getByText('Event timeline', { exact: true }).click();
    await expect(resident.locator('.event-log button')).toHaveCount(7);
    await inspect('replay', 'light');
    await resident.screenshot({
      path: evidenceDir + '/web-replay.png',
      fullPage: true,
    });
    await theme('dark');
    await inspect('replay', 'dark');
    await resident.screenshot({
      path: evidenceDir + '/web-dark-replay.png',
      fullPage: true,
    });
    await resident
      .getByRole('button', { name: /First reading in the alert sequence/ })
      .click();
    await expect(resident.locator('.incident')).toHaveCount(0);
    await expect(resident.locator('.event-log button')).toHaveCount(1);
    await resident.getByText('Event timeline', { exact: true }).click();
    await resident.getByRole('button', { name: 'Return to live' }).click();
    await resident.waitForFunction(() => !!navigator.serviceWorker.controller);
    expect(
      await resident.evaluate(async () => {
        const names = await caches.keys();
        const urls = await Promise.all(
          names.map(async (n) =>
            (await (await caches.open(n)).keys()).map(
              (r) => new URL(r.url).pathname,
            ),
          ),
        );
        return urls
          .flat()
          .every((path) => path === '/' || path.startsWith('/assets/'));
      }),
    ).toBe(true);
    await host.close();
    closed = true;
    await expect(
      resident.getByText('Disconnected', { exact: true }),
    ).toBeVisible();
    await resident.reload({ waitUntil: 'domcontentloaded' });
    await expect(resident.locator('html')).toHaveAttribute(
      'data-theme',
      'dark',
    );
    await expect(
      resident.getByText('Disconnected', { exact: true }),
    ).toBeVisible({ timeout: 20000 });
    await expect(resident.locator('.incident code')).toHaveText(incidentId);
    await inspect('disconnected', 'dark');
    await resident.screenshot({
      path: evidenceDir + '/web-dark-disconnected.png',
      fullPage: true,
    });
    await theme('light');
    await inspect('disconnected', 'light');
    await resident.screenshot({
      path: evidenceDir + '/web-offline-reload.png',
      fullPage: true,
    });
    await resident.getByRole('button', { name: 'Run history' }).click();
    await resident.locator('.history button').first().click();
    await resident.getByRole('slider').focus();
    await resident.keyboard.press('End');
    await expect(resident.locator('.incident code')).toHaveText(incidentId);
    expect(errors).toEqual([]);
    console.log(
      'PASS • Chrome ' +
        browser.version() +
        ' • 1366×768 • paired examiner, rendered Three.js kitchen drill, silent replay and matching incident ' +
        incidentId,
    );
  } finally {
    await browser.close();
    if (!closed) await host.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
