import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {testService} from './test-service';
import {videoSource} from './camera-fixture';
import {background} from './windows/background';
import {pairWindow} from './demo-session';
import type {WorkerRequest as VisionRequest} from './windows/vision';
import type {VisionReply} from '../packages/core/src/camera-sample';

// Labelled detector-output replay. Transport and actual inference are checked
// independently by rtsp-check. Never request a physical camera or phone here.
async function run(){
  const dir=resolve('.relay-cache/gate-check');
  await mkdir(dir,{recursive:true});
  const video=await videoSource(dir);
  const host=await testService(1000,0,undefined,undefined,'replay');
  let n=0,enter=false;
  async function inspect(req:VisionRequest):Promise<VisionReply>{
    if(req.action!=='sample'||!req.raw)return {};
    const x=enter?[.31,.35,.41,.44,.52,.56,.61,.67][Math.min(n++,7)]:.26;
    return {signal:'personSeen',detail:'Synthetic tracked person',bodies:[{x:x*416,y:100,h:92,score:.92}]};
  }
  const worker=background(host.radio,host.url,'chrome',video,{inspect,close(){}});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader',
    '--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+video,'--use-fake-ui-for-media-stream']});
  try{
    for(const tray of [false,true]){
      enter=false;n=0;
      const page=await pairWindow(browser,host,'examiner',true,async p=>{
        await p.exposeFunction('relayVision',inspect);await worker.attach(p);
      });
      const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
      await click('Theft watch');await click('Enable camera');await click('Entrance');
      await expect(page.getByLabel('Require an inward crossing')).toBeChecked();
      await expect(page.getByText(/Passing by or lingering outside stays quiet/)).toBeVisible();
      await expect(page.getByText(/Alert on confirmed person activity/)).toHaveCount(0);
      const controls=await page.locator('.gate-switch').boundingBox(),picture=await page.locator('.feed video').boundingBox();
      expect(controls!.y+controls!.height).toBeLessThan(picture!.y);
      await expect(page.getByText('Synthetic tracked person')).toBeVisible();
      await page.getByLabel('Play local alarm').uncheck();
      if(tray)await page.getByLabel('Keep watching in the Windows tray').check();
      if(!tray)await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:resolve(dir,tray?'tray.png':'foreground.png'),fullPage:true});
      const pin='713952';
      await page.locator('input[type=password]').fill(pin);
      await click('Arm watch');
      await expect.poll(()=>host.radio.read().directional,{timeout:20000}).toBe(true);
      if(tray)await page.close();
      await new Promise(done=>setTimeout(done,1800));
      expect(host.radio.read().alarm).toBeNull();
      enter=true;
      await expect.poll(()=>host.radio.read().alarm,{timeout:12000}).toBe('intrusion');
      const state=host.radio.read();
      expect(state.events.filter(e=>e.id===state.id).map(e=>e.kind)).toEqual(['intrusion','armed']);
      const control=tray?await pairWindow(browser,host,'examiner',true):page;
      await control.locator('input[type=password]').fill(pin);
      await control.getByRole('button',{name:'Disarm watch'}).click();
      await expect.poll(()=>host.radio.read().id).toBeNull();
      await control.close();
      console.log('PASS synthetic person boxes over generated camera, presence quiet, single entry and PIN disarm',tray?'tray':'foreground');
    }
  }finally{await worker.close();await browser.close();await host.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
