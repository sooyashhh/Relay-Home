import { chromium, expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { testService } from './test-service';

async function check() {
  // Accelerated for interaction coverage. Never include this run in measured results.
  const host = await testService(300);
  const dir = '.relay-cache/hands';
  try {
    await mkdir(dir,{recursive:true});
    const browser = await chromium.launch({
      channel:'chrome', headless:true, args:['--enable-unsafe-swiftshader'],
    });
    try {
      const errors:string[] = [];
      const button = (page:Page,name:string) => page.getByRole('button',{name,exact:true});
      const open = async (examiner:boolean) => {
        const page = await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(host.url + (examiner ? '/examiner' : '/'));
        await page.getByLabel('Pairing code').fill(host.code(examiner?'examiner':'viewer'));
        await button(page,'Pair device').click();
        return page;
      };
      const viewer = await open(false), exam = await open(true);
      const tap = (name:string) => button(exam,name).tap({timeout:8000});
      const shot = async (name:string, width:number) => {
        await exam.setViewportSize({width,height:width===390?844:768});
        await exam.evaluate(()=>window.scrollTo(0,0));
        await expect.poll(()=>exam.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        await exam.screenshot({path:dir+'/'+name+'-'+width+'.png',fullPage:true});
      };
      const inspect = async (state:string) => {
        for(const mode of ['light','dark']){
          if(mode==='dark') await tap('Use dark theme');
          for(const width of [1366,390]) await shot(state+'-'+mode,width);
          if(mode==='dark') await tap('Use light theme');
        }
      };
      await exam.getByRole('link',{name:/Hands-on demo/}).click();
      await expect(exam.locator('.plan[aria-busy=false] canvas')).toBeVisible({timeout:20000});
      await expect(exam.getByText('Web dashboard',{exact:true})).toBeVisible();
      await expect(viewer.getByText('Hands-on demo')).toHaveCount(0);
      await inspect('start');
      await tap('Choose Entry on the plan');
      await expect(exam.getByText('What happened at the door?')).toBeVisible();
      await tap('Choose Power on the plan');
      await expect(exam.locator('.power-lines')).toHaveCount(1);
      await tap('Choose Smoke on the plan');
      const send = async (name:string) => {
        await tap('Start demo');
        await expect(exam.getByText('Waiting for you')).toBeVisible({timeout:15000});
        await expect(viewer.locator('.status')).toHaveText('paused');
        await expect(viewer.locator('.incident')).toHaveCount(0);
        if(name==='Send reading · 45'){
          await exam.reload();
          await expect(exam.getByText('Waiting for you')).toBeVisible({timeout:15000});
          await tap('Increase smoke index');
          await inspect('choice');
        }
        await tap(name);
      };
      const end = async () => {
        if(await button(exam,'End drill').isVisible()) await tap('End drill');
        await expect(viewer.locator('.status')).toHaveText('ended');
        await tap('Return to routine');
        await expect(viewer.locator('.status')).toHaveText('routine');
      };
      await send('Send reading · 44');
      await expect(exam.getByText('No alert triggered')).toBeVisible();
      await expect(viewer.locator('.status')).toHaveText('ended',{timeout:12000});
      await expect(viewer.locator('.incident')).toHaveCount(0);
      await end();
      await send('Send reading · 45');
      await expect(viewer.locator('.incident')).toContainText('45 then 45');
      await expect(exam.locator('.demo-receipts b')).toHaveText(/ms/);
      await expect(viewer.locator('.incident .contact')).toHaveCount(2);
      await expect(viewer.locator('.hob-effect.smoke')).toHaveCount(1);
      await expect(button(exam,'Watch recovery')).toBeVisible();
      await expect(viewer.locator('.status')).toHaveText('paused');
      await inspect('warning');
      await tap('Watch recovery');
      await expect(viewer.locator('.hob-effect.smoke')).toHaveCount(0);
      await expect(exam.getByText(/Recovered at/)).toBeVisible();
      await end();
      await tap('Entry');
      await send('Leave the shelf empty');
      await expect(viewer.locator('.incident')).toContainText('Possible unauthorized entry');
      await expect(button(exam,'Watch recovery')).toBeVisible();
      await shot('entry',390);
      await end();
      await tap('Power');
      await send('Fault signal on');
      await expect(viewer.locator('.incident')).toContainText('Short-circuit indication');
      await expect(exam.locator('.power-lines .flow')).toHaveCount(0);
      await expect(button(exam,'Watch recovery')).toBeVisible();
      await shot('fault',1366);
      await end();
      await exam.getByRole('link',{name:/All trials/}).click();
      await expect(exam.getByLabel('Private trial')).toBeVisible();
      expect(errors).toEqual([]);
      console.log('PASS',browser.version(),'dual screens, paired controls, reload, receipts, quiet and alert, entry, panel, reset.');
    } finally { await browser.close(); }
  } finally { await host.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
