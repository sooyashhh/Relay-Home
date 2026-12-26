import { expect, type Page } from '@playwright/test';
import { calibrate, firstTrialDay } from '../apps/server/src/routine';
import { loadEntryModel } from '../apps/server/src/entry-model';

export async function checkEntries(
  viewer: Page,
  exam: Page,
  onDecision?: (
    title: string,
    explanation: string,
    id: string,
    trial: string,
  ) => Promise<void>,
  evidence = 'evidence',
) {
  const button = (name: string) =>
    exam.getByRole('button', { name, exact: true });
  const selector = exam.getByLabel('Private trial');
  const profile = calibrate(24, firstTrialDay);
  const available = !!loadEntryModel(process.env.RELAY_ENTRY_MODEL);
  for (const [trial, hour, title] of [
    ['familiar-entry', 18, 'Familiar entry time'],
    ['unusual-entry', 2, 'Review entry time'],
  ] as const) {
    await selector.selectOption(trial);
    await button('Start').click();
    await expect(viewer.getByText(title, { exact: true })).toBeVisible({
      timeout: 25000,
    });
    await button('Pause').click();
    await expect(viewer.getByText('paused', { exact: true })).toBeVisible();
    await expect(button('Reveal')).toBeDisabled();
    const id = await viewer.locator('aside > code').innerText();
    const explanation =
      'Entry at this hour occurred on ' +
      profile.entryDaysByHour[hour] +
      ' of 28 calibration days.';
    await expect(viewer.locator('.entry')).toContainText(explanation);
    await expect(viewer.locator('.entry')).toContainText(
      'Clock rule · ' + (hour === 2 ? 'Review' : 'Ordinary'),
    );
    if (!available) {
      await expect(viewer.locator('.entry')).toContainText('Rules only');
      await expect(viewer.locator('.entry')).not.toContainText('score');
    } else {
      await expect(viewer.locator('.entry')).toContainText('Log-odds');
      await expect(viewer.locator('.entry')).toContainText(
        'Model · ' + (hour === 2 ? 'Review' : 'Ordinary'),
      );
    }
    await expect(viewer.locator('.plan .resident')).toHaveCount(2);
    await expect(viewer.locator('.incident')).toHaveCount(0);
    await expect(viewer.locator('main')).not.toContainText(trial);
    await expect(exam.locator('.mono')).toContainText(id);
    await viewer.screenshot({
      path:
        evidence + '/web-' + (available ? '' : 'fallback-') + trial + '.png',
    });
    await onDecision?.(title, explanation, id, trial);
    await button('End').click();
    await button('Reveal').click();
    await expect(exam.getByRole('status')).toContainText(
      trial + ' · seed 24 · ' + title,
    );
    await expect(exam.getByRole('status')).toContainText(
      'Clock outcome · Correct',
    );
    await expect(exam.getByRole('status')).toContainText(
      'Model outcome · ' + (available ? 'Correct' : 'Unavailable'),
    );
    const slider = viewer.getByRole('slider');
    await slider.focus();
    await viewer.keyboard.press('Home');
    for (let n = 0; n < 5; n++) await viewer.keyboard.press('ArrowRight');
    await expect(viewer.locator('.entry')).toHaveCount(0);
    await expect(viewer.locator('.plan .resident')).toHaveCount(1);
    await viewer.keyboard.press('ArrowRight');
    await expect(viewer.locator('.entry')).toContainText(explanation);
    await viewer.getByRole('button', { name: 'Return to live' }).click();
  }
  await selector.selectOption('kitchen-smoke');
}
