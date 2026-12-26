import {chromium,expect} from '@playwright/test';
import {randomInt} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {testService} from './test-service';
import {videoSource} from './camera-fixture';
import {background} from './windows/background';
import {pairWindow} from './demo-session';

async function run(){
  const dir=resolve('.relay-cache/tray');
  await mkdir(dir,{recursive:true});
  const video=await videoSource(dir);
  const host=await testService();
  const worker=background(host.radio,host.url,'chrome',video);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--enable-unsafe-swiftshader','--use-fake-device-for-media-stream',
    '--use-file-for-fake-video-capture='+video,'--use-fake-ui-for-media-stream','--mute-audio',
  ]});
  try{
    const viewer=await pairWindow(browser,host,'viewer',true);
    const owner=await pairWindow(browser,host,'examiner',true);
    await worker.attach(owner);
    const click=(name:string)=>owner.getByRole('button',{name,exact:true}).click();
    await click('Theft watch');await click('Enable camera');
    await owner.locator('video').waitFor();
    await owner.getByLabel('Play local alarm').uncheck();
    await owner.getByLabel('Keep watching in the Windows tray').check();
    await owner.screenshot({path:resolve(dir,'settings.png'),fullPage:true});
    await click('Use dark theme');
    await owner.setViewportSize({width:390,height:844});
    await owner.screenshot({path:resolve(dir,'settings-dark.png'),fullPage:true});
    const pin=String(randomInt(100000,1000000));
    await owner.locator('input[type=password]').fill(pin);
    await click('Arm watch');
    await expect(owner.getByText('Windows tray watch',{exact:true})).toBeVisible({timeout:18000});
    expect(host.radio.read().background).toBe(true);
    await viewer.close();await owner.close();
    await expect.poll(()=>host.radio.read().alarm,{timeout:24000}).toBe('changed');
    await wait(7200);
    expect(host.radio.read().feedLost).toBe(false);
    console.log('PASS tray camera detects a change after both windows close and keeps sending heartbeats');
    const reopened=await pairWindow(browser,host,'examiner',true);
    await worker.attach(reopened);
    await expect(reopened.getByText('Windows tray watch',{exact:true})).toBeVisible();
    await reopened.screenshot({path:resolve(dir,'reopened.png'),fullPage:true});
    await reopened.locator('input[type=password]').fill(pin);
    await reopened.getByRole('button',{name:'Disarm watch'}).click();
    await expect.poll(()=>host.radio.read().id).toBeNull();
    await wait(800);
    await expect(reopened.getByText('Enable camera',{exact:true})).toBeVisible();
    console.log('PASS reopened examiner, disarm and camera off');
  }finally{await worker.close();await browser.close();await host.close();}
}
run().catch(e=>{console.error(String(e).split('Call log')[0]);process.exitCode=1;});
