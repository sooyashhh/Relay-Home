import { chromium, expect, type Page } from '@playwright/test';
import { setTimeout as delay } from 'node:timers/promises';
import { testService } from './test-service';

// Exercise the prebuilt site with real-time samples. Never replace frozen evidence.
async function rehearse() {
  const timed = process.argv.includes('--timed');
  const familiar = process.argv.includes('--familiar');
  const host = await testService();
  try {
    const browser = await chromium.launch({
      channel: 'chrome',
      args: ['--enable-unsafe-swiftshader', '--proxy-server=http://127.0.0.1:1',
        '--proxy-bypass-list=127.0.0.1'],
    });
    try {
      const errors: string[] = [];
      const button = (page: Page, name: string) =>
        page.getByRole('button', { name, exact: true });
      const resident = await browser.newPage({viewport: {width:1366,height:768}});
      const faculty = await browser.newPage({viewport: {width:360,height:800},hasTouch:true});
      for (const [page, role] of [[resident,'viewer'],[faculty,'examiner']] as const) {
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(host.url + (role === 'viewer' ? '/' : '/examiner'));
        await page.getByLabel('Pairing code').fill(host.code(role));
        await button(page,'Pair device').click();
      }
      const exam = (name: string) => button(faculty,name).tap();
      const view = (name: string) => button(resident,name).click();
      const status = resident.locator('.status');
      const widthCheck = async () => expect(await faculty.evaluate(
        () => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await expect(resident.locator('.plan canvas')).toBeVisible();
      await expect(faculty.getByText('Web dashboard · sound off')).toBeVisible();
      await widthCheck();
      const start = performance.now();
      const seconds = () => (performance.now() - start) / 1000;
      const cue = async (at: number, text: string) => {
        console.log(seconds().toFixed(1) + ' s | ' + text);
        if (timed) {
          expect(seconds(), text).toBeLessThan(at);
          await delay(Math.max(0, (at - seconds()) * 1000));
        }
      };
      const trial = familiar ? 'familiar-entry' : 'unusual-entry';
      const choose = faculty.getByLabel('Private trial');
      await choose.selectOption(trial);
      await exam('Start');
      await expect(status).toHaveText('running');
      const id = await resident.locator('aside > code').innerText();
      await expect(faculty.locator('.mono')).toContainText(id);
      await expect(button(faculty,'Reveal')).toBeDisabled();
      await expect(resident.locator('main')).not.toContainText(trial);
      await expect(resident.locator('.entry')).toContainText(
        (familiar ? '19' : '0') + ' of 28 calibration days.', {timeout:15000});
      await expect(status).toHaveText('ended',{timeout:23000});
      await cue(25,'Entry completed with the private label withheld');
      await exam('Reveal');
      await expect(faculty.getByRole('status')).toContainText(trial+' · seed 24');
      await widthCheck();
      const slider = resident.getByRole('slider');
      await slider.press('Home');
      for(let n=1;n<6;n++) await slider.press('ArrowRight');
      await expect(resident.locator('.entry')).toHaveCount(0);
      await slider.press('ArrowRight');
      await expect(resident.locator('.entry')).toContainText('Model ·');
      await view('Return to live');
      await cue(60,'Reveal and replay across observations 6 and 7');
      await view('Engineering');
      await resident.getByRole('button',{name:/Household model · False alerts/}).click();
      await expect(resident.getByLabel('Held-out trial').locator('option')).toHaveCount(23);
      await expect(resident.getByText(/Recorded label · Ordinary/)).toBeVisible();
      await view('Close engineering');
      await cue(95,'Inspected a false alert from the frozen experiment');
      await choose.selectOption('kitchen-smoke');
      await exam('Start');
      await expect(resident.getByText('Elevated smoke index')).toBeVisible({timeout:20000});
      await exam('Pause');
      await expect(status).toHaveText('paused');
      const incident = await resident.locator('.incident code').innerText();
      await expect(resident.locator('.incident')).toContainText('45 then 56');
      await cue(135,'Paused with one smoke warning and its evidence');
      await exam('Show calculation');
      await faculty.getByLabel('Recorded observation').selectOption('1');
      await expect(faculty.getByText('230 V × 5 A × 1 ≈ 1,150 W')).toBeVisible();
      await widthCheck();
      await view('Power flow');
      await exam('Resume');
      await expect(status).toHaveText('ended',{timeout:20000});
      await resident.getByText('Event timeline',{exact:true}).click();
      await resident.getByRole('button',{name:/First reading in the alert sequence/}).click();
      await expect(resident.locator('.incident')).toHaveCount(0);
      await slider.press('ArrowRight');
      await expect(resident.locator('.incident code')).toHaveText(incident);
      await view('Return to live');
      await exam('Reset');
      await expect(status).toHaveText('routine');
      expect(errors).toEqual([]);
      await cue(180,'Verified power, replay ID and return to routine');
      console.log('PASS | '+trial+' | '+browser.version()+' | '+(timed?'timed':'continuous'));
    } finally { await browser.close(); }
  } finally { await host.close(); }
}
rehearse().catch(e => { console.error(e); process.exitCode = 1; });
