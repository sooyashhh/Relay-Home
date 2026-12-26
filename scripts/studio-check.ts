import { chromium, expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { testService } from './test-service';

async function check(){
  const host=await testService(450);
  const dir='.relay-cache/studio';
  try{
    await mkdir(dir,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
    try{
      const errors:string[]=[],commands:string[]=[];
      const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
      async function pair(role:'viewer'|'examiner'){
        const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
        page.on('pageerror',e=>errors.push(e.message));
        page.on('request',r=>{if(r.url().endsWith('/api/command'))commands.push(r.postDataJSON().action);});
        page.setDefaultTimeout(14000);
        await page.goto(host.url+(role==='viewer'?'/':'/examiner#hands-on'));
        await page.getByLabel('Pairing code').fill(host.code(role));
        await button(page,'Pair device').click();
        await page.locator('.plan canvas').first().waitFor();
        return page;
      }
      const viewer=await pair('viewer'),exam=await pair('examiner');
      const click=async(name:string,page=exam)=>button(page,name).tap();
      async function shot(name:string,page=exam){
        await page.waitForTimeout(680); // Include the settled camera, after the 490 ms flight.
        await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('dialog')?.scrollTo(0,0);});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth)).toBe(true);
        await page.screenshot({path:dir+'/'+name+'.png',fullPage:true});
        console.log('Checked',name);
      }
      const seq=async(n:number)=>expect(exam.locator('.demo-caption>span')).toHaveText('Observation '+n);
      await expect(exam.getByText('Web dashboard',{exact:true})).toBeVisible();
      await shot('overview');
      await click('Floor plan');
      await expect(exam.locator('.plan[aria-busy=false] canvas')).toBeVisible();
      await click('3D');
      await exam.getByLabel('Focus room').selectOption('bed-east');
      await expect(exam.getByText(/in room/)).toBeVisible();
      await shot('bedroom');
      await click('Reset view');
      await click('Use dark theme');
      await click('3D home',viewer);
      await expect(viewer.locator('.tour img')).toBeVisible();
      await expect(button(viewer,'Free play')).toHaveCount(0);
      await click('Explore in 3D',viewer);
      await click('Free play');
      await seq(1);
      await click('Choose Entry on the plan');
      await click('Open door');await seq(2);
      await shot('front-door');
      await click('Walk in');await seq(3);
      await expect(exam.locator('.learned')).toContainText('Model');
      await shot('entry');
      await click('Take parcel');await seq(4);
      await click('+1 s');await seq(5);
      await expect(viewer.locator('.incident')).toHaveCount(0);
      await click('+1 s');await seq(6);
      await expect(viewer.locator('.tour')).toBeVisible();
      await expect(viewer.locator('.tour .demo-outcome')).toContainText('Possible unauthorized entry');
      await expect(exam.locator('.demo-receipts b')).toHaveText(/ms/);
      await shot('theft');await shot('resident',viewer);
      await click('Close door');await seq(7);
      await click('Return parcel');await seq(8);
      await expect(exam.locator('.demo-outcome')).toContainText('Recovered at #8');
      await click('Finish free play');
      await expect(exam.locator('.demo-caption')).toContainText('Drill ended');
      const before=commands.length;
      await click('First sign · #3');
      await expect(exam.locator('.observation')).toContainText('No alert at this point');
      await expect(exam.locator('.observation')).not.toContainText('Mira');
      await click('Play observations');
      await expect(exam.locator('.observation')).toContainText('Readings recovered',{timeout:11000});
      await click('Exit replay');
      await click('Alert · #6');
      await expect(exam.locator('.observation')).toContainText('Mira');
      await expect(exam.getByRole('button',{name:/Start new run from/})).toHaveCount(0);
      await shot('replay');
      await click('Exit replay');
      const old=await exam.locator('.demo-id').innerText();
      await click('First sign · #3');
      expect(commands.length).toBe(before);
      await click('Start new run from #3');
      await expect(exam.locator('.demo-id')).not.toHaveText(old);
      await click('Take parcel');await seq(4);
      await click('Return parcel');await seq(5);
      await click('Close door');await seq(6);
      await expect(viewer.locator('.incident')).toHaveCount(0);
      await click('Back to live view',viewer);
      await click('Power');
      await expect(exam.locator('.wiring .flow')).toHaveCount(3);
      await shot('power');
      await click('Outage');await seq(7);
      await expect(exam.locator('.wiring .flow')).toHaveCount(0);
      await expect(viewer.locator('.incident')).toHaveCount(0);
      await click('Fault');await seq(8);
      await expect(viewer.locator('.incident')).toContainText('Short-circuit indication');
      await shot('blackout');
      await click('Restore');await seq(9);
      await click('Smoke');
      await exam.setViewportSize({width:390,height:844});
      await click('Add smoke');await seq(10);
      await click('+1 s');await seq(11);
      await expect(viewer.locator('.incident').first()).toContainText('Kitchen smoke');
      await shot('smoke-phone');
      await click('Clear air');await seq(12);
      await click('Finish free play');
      await click('Return to routine');
      await click('Use light theme');
      await shot('phone');
      await click('Free play');
      await click('Open door');await seq(2);
      await click('Walk in');await seq(3);
      await shot('walk-phone');
      await click('Finish free play');
      await click('Return to routine');
      await click('Smoke');
      await click('Start demo');
      await expect(exam.getByText('Waiting for you')).toBeVisible();
      await click('Send 45');
      await expect(viewer.locator('.incident').first()).toContainText('Kitchen smoke');
      expect(errors).toEqual([]);
      console.log('PASS | 3D and plan, entry, AI, receipts, recovery, silent replay, fork, outage, fault, smoke, mobile and guided shortcuts.');
    }finally{await browser.close();}
  }finally{await host.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
