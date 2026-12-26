import { chromium, expect } from '@playwright/test';
import { testService } from './test-service';
import { mkdir } from 'node:fs/promises';
import { hazardNames, type Hazard, type Role } from '@relay/core';
import type { Trial } from '../apps/server/src/simulation';

// Functional checks only. This accelerated clock is never a delivery benchmark.
async function check() {
  const host = await testService(300);
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    await mkdir('evidence', { recursive: true });
    const errors: string[] = [];
    async function open(role: Role) {
      const page = await browser.newPage({
        viewport:
          role === 'viewer'
            ? { width: 1366, height: 768 }
            : { width: 412, height: 915 },
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(host.url + (role === 'viewer' ? '/' : '/examiner'));
      await page.getByLabel('Pairing code').fill(host.code(role));
      await page.getByRole('button', { name: 'Pair device' }).click();
      return page;
    }
    const viewer = await open('viewer'),
      exam = await open('examiner');
    const button = (name: string) =>
      exam.getByRole('button', { name, exact: true });
    await expect(exam.getByText('Web dashboard · sound off')).toBeVisible();
    const scenarios: [Trial, Hazard | null][] = [
      ['ordinary-cooking', null],
      ['kitchen-fire', 'fire'],
      ['stable-gas', null],
      ['lpg-rise', 'gas'],
      ['ordinary-item-move', null],
      ['entry-item-loss', 'entry'],
      ['stable-voltage', null],
      ['voltage-swing', 'fluctuation'],
      ['brief-load', null],
      ['sustained-load', 'overload'],
      ['scheduled-outage', null],
      ['short-circuit', 'fault'],
      ['scheduled-rest', null],
      ['distress-signal', 'distress'],
      ['sit-down', null],
      ['fall-motion', 'fall'],
    ];
    for (const [trial, kind] of scenarios) {
      if (trial === 'stable-voltage' || trial === 'scheduled-rest')
        await viewer.getByRole('button', { name: 'Power flow' }).click();
      await exam.getByLabel('Private trial').selectOption(trial);
      await button('Start').click();
      await expect(exam.getByText(/running ·/)).toBeVisible();
      if (kind) {
        const alert = viewer.locator('.incident');
        await expect(
          exam.getByText(/running · 1[2-4] observations/),
        ).toBeVisible({ timeout: 12000 });
        await button('Pause').click({ timeout: 3500 });
        await expect(alert).toContainText(hazardNames[kind], {
          timeout: 15000,
        });
        await expect(viewer.getByText('paused', { exact: true })).toBeVisible();
        await expect(alert.locator('.contact')).toHaveCount(2);
        await expect(viewer.locator('.hob-effect.fire')).toHaveCount(
          kind === 'fire' ? 1 : 0,
        );
        await expect(alert).toContainText(
          'Drill · Family inbox · Mira · Delivered',
        );
        await expect(alert).toContainText(
          'Drill · Simulated call · Dev · Ringing',
        );
        await expect(viewer.locator('aside h2')).toHaveText(
          ['entry', 'fault', 'fluctuation', 'fall', 'distress'].includes(kind)
            ? 'Living & dining'
            : 'Kitchen',
        );
        if (kind === 'fault') {
          await expect(viewer.locator('.power-details')).toContainText(
            'No supply · 0.00 A · 0 W',
          );
          await expect(
            viewer.locator('.power-lines [data-energized="false"]'),
          ).toHaveCount(3);
          await expect(viewer.locator('.power-lines .flow')).toHaveCount(0);
        }
        if (kind === 'overload') {
          await expect(
            viewer.locator('.power-lines [data-energized="true"]'),
          ).toHaveCount(3);
          await button('Show calculation').click();
          await exam.getByLabel('Recorded observation').selectOption('1');
          await expect(
            exam.getByText('230 V × 5 A × 1 ≈ 1,150 W'),
          ).toBeVisible();
          await exam.screenshot({
            path: 'evidence/examiner-calculation.png',
            fullPage: true,
          });
          await button('Hide calculation').click();
        }
        await viewer.screenshot({
          path: 'evidence/web-' + kind + '.png',
          fullPage: true,
        });
        if (kind === 'fire')
          await exam.screenshot({
            path: 'evidence/examiner-mobile.png',
            fullPage: true,
          });
        const seq = Number(
          (await alert.innerText()).match(/Observation (\d+)/)?.[1],
        );
        const id = await alert.locator('code').innerText();
        const slider = viewer.getByRole('slider');
        await slider.focus();
        await viewer.keyboard.press('Home');
        if (kind === 'fault')
          await expect(
            viewer.locator('.power-lines [data-energized="true"]'),
          ).toHaveCount(3);
        for (let i = 1; i < seq - 1; i++)
          await viewer.keyboard.press('ArrowRight');
        await expect(alert).toHaveCount(0);
        await expect(viewer.locator('.hob-effect')).toHaveCount(0);
        await expect(viewer.locator('.contact')).toHaveCount(0);
        await viewer.keyboard.press('ArrowRight');
        await expect(alert.locator('code')).toHaveText(id);
        await viewer.getByRole('button', { name: 'Return to live' }).click();
        await button('Resume').click();
      }
      await expect(exam.getByText(/ended · 20 observations/)).toBeVisible({
        timeout: 15000,
      });
      await button('Reveal').click();
      await expect(exam.getByRole('status')).toContainText(
        kind ? 'Rule alerted' : 'Rule did not alert',
      );
      await expect(viewer.locator('.incident')).toHaveCount(kind ? 1 : 0);
      if (kind)
        await expect(viewer.locator('.summary')).toHaveText(
          'Readings recovered',
        );
      console.log('PASS', trial);
    }
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
    await host.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
