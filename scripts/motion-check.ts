import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { testService } from './test-service';

async function check() {
  const host = await testService();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  const viewport = { width: 1920, height: 1080 };
  try {
    const viewer = await browser.newPage({ viewport });
    const examiner = await browser.newPage();
    const errors: string[] = [];
    await mkdir('evidence', { recursive: true });
    for (const [page, role] of [
      [viewer, 'viewer'],
      [examiner, 'examiner'],
    ] as const) {
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(host.url + (role === 'viewer' ? '/' : '/examiner'));
      await page.getByLabel('Pairing code').fill(host.code(role));
      await page.getByRole('button', { name: 'Pair device' }).click();
    }
    const act = (name: string) =>
      examiner.getByRole('button', { name, exact: true }).click();
    const choose = async (trial: string) => {
      await examiner.getByLabel('Private trial').selectOption(trial);
      await act('Start');
      await expect(viewer.locator('.status')).toHaveText('running');
    };
    const figures = viewer.locator('.resident');
    await expect(figures).toHaveCount(2);
    await viewer.getByRole('button', { name: 'Zoom to room' }).click();
    await expect(
      viewer.getByRole('button', { name: 'Full home' }),
    ).toBeVisible();
    await viewer.keyboard.press('Escape');
    await expect(
      viewer.getByRole('button', { name: 'Zoom to room' }),
    ).toBeVisible();
    await choose('familiar-entry');
    await expect(figures).toHaveCount(1);
    await expect(figures).toHaveCount(2, { timeout: 12000 });
    await viewer.waitForFunction(
      () =>
        document.querySelector('.resident')?.getAnimations({ subtree: true })
          .length,
      {},
      { timeout: 4000 },
    );
    // Sample browser callbacks in the foreground. This cannot measure physical display refresh.
    const sample = await viewer.evaluate(async () => {
      const ms: number[] = [];
      const x: number[] = [];
      const el = document.querySelector('.resident')!;
      const start = performance.now();
      let previous = start;
      while (previous - start < 2300) {
        const now = await new Promise<number>((r) => requestAnimationFrame(r));
        if (now > previous) ms.push(now - previous);
        previous = now;
        x.push(el.getBoundingClientRect().x);
      }
      return { ms: ms.slice(1), x };
    });
    expect(Math.max(...sample.x) - Math.min(...sample.x)).toBeGreaterThan(20);
    expect(new Set(sample.x.map(Math.round)).size).toBeGreaterThan(8);
    const sorted = [...sample.ms].sort((a, b) => a - b);
    const p95Ms = sorted[Math.ceil(sorted.length * 0.95) - 1];
    await writeFile(
      'evidence/web-motion.json',
      JSON.stringify(
        {
          browser: browser.version(),
          viewport,
          context:
            'Foreground requestAnimationFrame intervals during entry, Chrome headless on rehearsal laptop',
          p95Ms,
          frameCount: sorted.length,
          intervalsMs: sample.ms,
          figureX: sample.x,
        },
        null,
        2,
      ),
    );
    await act('Pause');
    await expect(viewer.locator('.status')).toHaveText('paused');
    const animating = () =>
      viewer
        .locator('.plan')
        .evaluate((el) => el.getAnimations({ subtree: true }).length);
    expect(await animating()).toBe(0);
    await act('End');
    await choose('sit-down');
    await expect(viewer.locator('[data-pose="Seated"]')).toHaveCount(1, {
      timeout: 10000,
    });
    await act('Pause');
    await viewer.screenshot({ path: 'evidence/web-seated.png' });
    await act('End');
    await viewer.emulateMedia({ reducedMotion: 'reduce' });
    await choose('fall-motion');
    await expect(viewer.locator('[data-pose="Horizontal"]')).toHaveCount(1, {
      timeout: 10000,
    });
    await expect(viewer.locator('.incident')).toHaveCount(1);
    expect(await animating()).toBe(0);
    await act('Pause');
    await viewer.screenshot({ path: 'evidence/web-horizontal.png' });
    await viewer.getByRole('slider').press('Home');
    await expect(viewer.locator('[data-pose="Horizontal"]')).toHaveCount(0);
    expect(await animating()).toBe(0);
    expect(errors).toEqual([]);
    console.log(
      'PASS ·',
      sorted.length,
      'frame intervals, p95',
      p95Ms.toFixed(2),
      'ms · gait, rest, horizontal pose and replay',
    );
  } finally {
    await browser.close();
    await host.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
