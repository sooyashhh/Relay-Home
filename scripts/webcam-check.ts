// Opt-in operator-assisted commissioning. Do not run with unattended checks.
// Only aggregate sensor and event measurements. No media files, screenshots, or traces.
import {chromium} from '@playwright/test';
import {randomInt} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {testService} from './test-service';
import {pairWindow} from './demo-session';

async function check(){
  if(!process.argv.includes('--physical-camera'))throw Error('Physical camera requires an explicit operator request');
  const host=await testService();
  try{
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
    try{
      const resident=await pairWindow(browser,host,'viewer',true);
      const owner=await pairWindow(browser,host,'examiner',true);
      await owner.context().grantPermissions(['camera'],{origin:host.url});
      const press=(name:string)=>owner.getByRole('button',{name,exact:true}).click({timeout:7000});
      await press('Theft watch');
      await owner.getByLabel('Play local alarm').uncheck();
      await press('Enable camera');
      const video=owner.locator('video');
      await video.waitFor({state:'visible',timeout:12500});
      await wait(2300);
      const info=await video.evaluate((v:HTMLVideoElement)=>{
        const s=v.srcObject as MediaStream;
        const t=s.getVideoTracks()[0];
        return {camera:t.label.split('(')[0].trim(),width:v.videoWidth,height:v.videoHeight,
          frameTime:v.currentTime,active:t.readyState,microphones:s.getAudioTracks().length};
      });
      console.log('VIDEO',JSON.stringify(info));
      if(!/ACER HD/i.test(info.camera)||info.frameTime<=0||info.microphones)throw Error('Expected laptop camera unavailable');
      const pin=String(randomInt(100000,1000000));
      const enter=()=>owner.locator('input[type=password]').fill(pin);
      await enter();
      await press('Arm watch');
      await wait(950);
      const banner=resident.locator('.watch-banner');
      if(!await banner.count())throw Error('Cannot arm: '+(await owner.locator('[role=alert]').allTextContents()).join(' '));
      const start=Date.now();
      const changes:number[]=[];
      while(Date.now()-start<65000){
        const reading=await owner.locator('.guard-foot b').innerText({timeout:3500});
        changes.push(Number(reading.match(/(\d+)%/)?.[1]??0));
        const kind=await banner.innerText();
        if(!kind.includes('Watch armed')){
          console.log('RESIDENT',kind,'ms after arm',Date.now()-start);
          break;
        }
        if(changes.length===7)console.log('BASELINE',Math.max(...changes),'percent. READY TO REMOVE');
        if(changes.length%15===0)console.log('peak last readings',Math.max(...changes.slice(-15)));
        await wait(400);
      }
      console.log('PEAK',Math.max(...changes),'percent,',changes.length,'samples');
      const detected=(await banner.innerText()).includes('Item area changed');
      await press('Stop camera');
      await banner.filter({hasText:'Feed interrupted'}).waitFor({timeout:6000});
      console.log('FEED LOSS verified',await banner.innerText());
      await enter();await press('Disarm watch');
      await banner.waitFor({state:'detached',timeout:5000});
      console.log('EVENTS',await owner.locator('.guard-history b').allInnerTexts());
      const released=await video.evaluate((v:HTMLVideoElement)=>!(v.srcObject as MediaStream)?.active);
      console.log('DISARMED',released);
      if(!detected||!released)throw Error('Item change or camera release not verified');
    }finally{await browser.close();}
  }finally{await host.close();}
}
check().catch(err=>{console.error(String(err).split('Call log')[0]);process.exitCode=1;});
