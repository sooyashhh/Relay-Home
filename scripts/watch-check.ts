import {videoSource} from './camera-fixture';
import { chromium, expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomInt } from 'node:crypto';
import { testService } from './test-service';
import { pairWindow } from './demo-session';

const dir=resolve('.relay-cache/watch');
async function run(){
  await mkdir(dir,{recursive:true});
  const input=await videoSource(dir);
  const host=await testService();
  try{
    const browser=await chromium.launch({channel:'chrome',headless:true,args:[
      '--enable-unsafe-swiftshader','--use-fake-device-for-media-stream',
      '--use-file-for-fake-video-capture='+input,'--use-fake-ui-for-media-stream',
    ]});
    try{
      const viewer=await pairWindow(browser,host,'viewer',true);
      const exam=await pairWindow(browser,host,'examiner',true);
      const errors:string[]=[];
      const posts:string[][]=[];
      for (const page of [exam,viewer]){
        page.on('pageerror',e=>errors.push(e.message));
        page.on('request',r=>{
          if(r.url().endsWith('/api/watch')) posts.push(Object.keys(r.postDataJSON()).sort());
        });
      }
      const shot=async(page:Page,name:string,width=1366)=>{
        await page.setViewportSize({width,height:width===390?844:768});
        await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        await page.screenshot({path:dir+'/'+name+'.png',fullPage:true});
      };
      const click=(page:Page,name:string)=>page.getByRole('button',{name,exact:true}).click({timeout:15000});
      await expect(viewer.locator('.resident').first()).toBeVisible({timeout:20000});
      await shot(viewer,'dashboard');
      await expect(viewer.getByRole('button',{name:'Theft watch'})).toHaveCount(0);
      for(const dark of [false,true]){
        if(dark)await click(exam,'Use dark theme');
        await click(exam,'3D home');
        await exam.locator('.tour img').evaluate((el:HTMLImageElement)=>el.decode());
        const theme=dark?'night':'day';
        await shot(exam,'angle-'+theme);
        await shot(exam,'angle-'+theme+'-phone',390);
        await click(exam,'Explore in 3D');
        await exam.locator('.tour canvas').waitFor();
        await click(exam,'Rotate left');
        await shot(exam,'orbit-'+theme+'-phone',390);
        await click(exam,'Rotate right');
        await shot(exam,'orbit-'+theme);
        await click(exam,'Back to live view');
        await click(exam,'Theft watch');
        await expect(exam.locator('video')).toBeHidden();
        await shot(exam,'watch-'+theme);
        await shot(exam,'watch-'+theme+'-phone',390);
        await click(exam,'Back to trials');
        await exam.setViewportSize({width:1366,height:768});
      }
      await click(exam,'Use light theme');
      await click(exam,'Theft watch');
      await click(exam,'Enable camera');
      await expect(exam.locator('video')).toBeVisible({timeout:15000});
      await exam.getByLabel('Play local alarm').uncheck();
      const code=String(randomInt(100000,1000000));
      const pin=exam.locator('input[type=password]');
      await pin.fill(code);
      await expect.poll(()=>exam.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.5);
      await click(exam,'Arm watch');
      await expect(viewer.locator('.watch-banner')).toContainText('Watch armed');
      await expect(viewer.locator('.watch-banner')).toContainText('Item area changed',{timeout:22000});
      await expect(exam.locator('.guard-history')).toContainText('Item area changed');
      await shot(exam,'changed');
      await shot(viewer,'resident-alert');
      await pin.fill('000000');
      await click(exam,'Disarm watch');
      await expect(exam.getByText('Incorrect watch PIN')).toBeVisible();
      // A successful camera heartbeat must never clear the failed disarm message.
      for(let i=0;i<2;i++)await exam.waitForResponse(r=>r.url().endsWith('/api/watch')&&
        r.ok()&&r.request().postDataJSON()?.action==='pulse');
      await expect(exam.getByText('Incorrect watch PIN')).toBeVisible();
      await click(exam,'Stop camera');
      await expect(viewer.locator('.watch-banner')).toContainText('Feed interrupted');
      await pin.fill(code);
      await click(exam,'Disarm watch');
      await expect(viewer.locator('.watch-banner')).toHaveCount(0);
      await expect(exam.locator('.guard-history>div')).toHaveCount(4);
      await exam.reload();
      await click(exam,'Theft watch');
      await expect(exam.locator('.guard-history>div')).toHaveCount(4);
      await expect(exam.locator('video')).toBeHidden();
      expect(posts.every(keys=>['action,mode,pin','action,id,pin','action,fresh,id,percent,signal',
        'action,fresh,id,observedAt,percent,signal'].includes(keys.join(',')))).toBe(true);
      expect(errors).toEqual([]);
      console.log('PASS | Rendered both themes and viewports, 3D rotation, generated camera stream, resident alert, PIN rejection, camera loss, disarm and history');
    } finally {await browser.close();}
  } finally{await host.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
