import {chromium,expect,type Page} from '@playwright/test';
import {resolve} from 'node:path';
import {createHash,X509Certificate} from 'node:crypto';
import {videoSource} from './camera-fixture';
import {phoneSetup} from './phone-check';
import {pairWindow} from './demo-session';

async function run(){
  const {origin,cert,host,close,admin}=await phoneSetup();
  const trust=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const video=await videoSource(resolve('.relay-cache'));
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-certificate-errors-spki-list='+trust,
    '--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+video]});
  const shot=async(p:Page,name:string)=>{
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await p.screenshot({path:resolve('.relay-cache/phone-'+name+'.png'),fullPage:true});
  };
  try{
    const laptop=await browser.newPage({viewport:{width:1366,height:768}});
    await laptop.goto(host.url+'/home/');
    await laptop.getByLabel('Six-digit browser code').fill((await (await admin('issue')).json()).code);
    await laptop.getByRole('button',{name:'Connect to hub'}).click();
    await expect(laptop.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    const examiner=await pairWindow(browser,host,'examiner',true);
    await examiner.getByRole('button',{name:'Theft watch',exact:true}).click();
    await expect(examiner.getByRole('heading',{name:'Choose a camera'})).toBeVisible();
    for(const label of ['iPhone','Android']){
      const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},userAgent:'Mozilla/5.0 ('+label+')'});
      const errors:string[]=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(12000);
      const button=(name:string)=>p.getByRole('button',{name,exact:true});
      await p.goto((await (await admin('invite')).json()).link);
      await expect(p.getByRole('status')).toHaveText(/^\d{6}$/);
      await admin('approve','examiner',(await (await admin('status')).json()).claim.id);
      const use=button('Use this phone as a camera');
      await expect(use).toBeVisible({timeout:10000});
      if(label==='iPhone'){
        // An older installed shell can still authenticate and display "Disarmed".
        // Mark only the fixture's cached HTML, leaving JS, API and grant untouched.
        await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await p.evaluate(async()=>{
          const key=(await caches.keys()).find(k=>k.startsWith('relay-home-'))!;
          const cache=await caches.open(key),html=await cache.match('/home/');
          if(!html)throw Error('Offline shell missing');
          await cache.put('/home/',new Response((await html.text()).replace('<head>','<head><meta name="previous-shell">'),
            {headers:{'Content-Type':'text/html'}}));
        });
        await p.reload();
        await expect(p.locator('meta[name="previous-shell"]')).toHaveCount(0);
        await expect(use).toBeVisible();
        await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
        console.log('PASS online navigation bypasses the old shell and keeps phone approval');
      }
      if(label==='Android')await button('Front camera').click();
      if(label==='iPhone'){
        await p.context().grantPermissions([],{origin});
        await use.click();
        await expect(p.getByText(/Camera unavailable. Allow camera access/)).toBeVisible();
        expect(host.radio.read().id).toBeNull();
        await p.setViewportSize({width:320,height:680});
        await expect(p.getByText(/Camera unavailable. Allow camera access/)).toHaveCSS('color','rgb(233, 172, 100)');
        await shot(p,'denied');
        await p.setViewportSize({width:1366,height:768});
        await shot(p,'denied-desktop');
        await p.setViewportSize({width:390,height:844});
        console.log('PASS denied camera access, no watch and 320 px recovery guidance');
      }
      await p.context().grantPermissions(['camera'],{origin});
      if(label==='iPhone'){
        await p.setViewportSize({width:1366,height:768});
        await shot(p,'start-desktop');
        await p.setViewportSize({width:390,height:844});
      }
      await shot(p,'start');
      await use.click();
      const local=p.getByLabel('Live local camera');
      await expect(local).toBeVisible({timeout:15000});
      await expect.poll(()=>local.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.2);
      await button('Show hub analysis').click();
      await expect(p.getByAltText('Live phone camera')).toBeVisible({timeout:15000});
      await expect(laptop.getByAltText('Live phone camera')).toBeVisible({timeout:12000});
      await expect(laptop.getByRole('button',{name:'Arm entrance'})).toHaveCount(0);
      await expect(p.getByText('Video ready')).toBeVisible({timeout:20000});
      await expect(p.getByText('Phone connected',{exact:true})).toHaveCount(0);
      await shot(p,'preview');
      await button('Show smooth live view').click();
      await expect(local).toBeVisible();
      if(label==='iPhone'){
        await expect(examiner.getByAltText('Phone camera preview')).toBeVisible();
        await shot(examiner,'theft-mirror');
        await button('Edit entrance').click();
        await button('Full height').click();
        await expect(button('Full height')).toHaveAttribute('aria-pressed','true');
        await shot(p,'height-mobile');
      }
      if(label==='Android'){
        await p.getByLabel('Watch for').selectOption('door');
        await p.getByRole('button',{name:'Move watched area'}).click();
        await p.getByText('Detection & privacy').click();
        await p.getByRole('button',{name:'Night',exact:true}).click();
        await p.getByLabel('Family hints & replay checks').check();
        await shot(p,'advanced');
      }
      await button(label==='Android'?'Arm watch':'Arm entrance').click();
      await p.getByLabel('Set a six-digit PIN').fill('352979');
      await button('Confirm arm').click();
      await expect(button('Disarm watch')).toBeVisible({timeout:10000});
      expect(host.radio.read().input).toBe('wifi');
      expect(host.radio.read().mode).toBe(label==='Android'?'door':'motion');
      await expect(laptop.getByRole('button',{name:'Disarm watch'})).toBeVisible();
      await shot(laptop,'viewer');
      await shot(p,'armed');
      if(label==='iPhone'){
        await expect(laptop.locator('.gate-overlay polygon')).toHaveAttribute('points','50,0 100,0 100,100 50,100');
        await shot(laptop,'height-desktop');
        await button('Stop sharing').click();
        await expect.poll(()=>host.radio.read().feedLost).toBe(true);
        await button('Resume camera').click();
        await expect.poll(()=>host.radio.read().feedLost,{timeout:12000}).toBe(false);
      }
      await button('Disarm watch').click();
      await p.getByLabel('Watch PIN').fill('352979');
      await button('Confirm disarm').click();
      await expect(use).toBeVisible({timeout:10000});
      await expect.poll(()=>p.evaluate(()=>document.querySelector('video')?.srcObject===null)).toBe(true);
      if(label==='iPhone'){
        await use.click();
        await expect(p.getByText('Video ready')).toBeVisible({timeout:20000});
        await p.getByLabel('Watch for').selectOption('whole');
        await expect(p.locator('.phone-area,.gate-overlay')).toHaveCount(0);
        await button('Quiet hub').click();
        await shot(p,'whole');
        await button('Arm watch').click();
        await p.getByLabel('Set a six-digit PIN').fill('352979');
        await button('Confirm arm').click();
        await expect(laptop.getByText('Watching for motion across the whole frame.')).toBeVisible();
        await expect(examiner.getByRole('heading',{name:'Whole frame motion'})).toBeVisible();
        await expect(examiner.getByAltText('Phone camera preview')).toBeVisible();
        await shot(examiner,'whole-desktop');
        await button('Disarm watch').click();
        await p.getByLabel('Watch PIN').fill('352979');
        await button('Confirm disarm').click();
        await expect(use).toBeVisible();
        await expect(examiner.getByAltText('Phone camera preview')).toHaveCount(0);
        console.log('PASS whole-frame watch, unarmed and armed Windows mirror, release');
      }
      if(label==='Android'){
        await use.click();
        await expect(local).toBeVisible();
        await button('Show hub analysis').click();
        await expect(p.getByAltText('Live phone camera')).toBeVisible();
        const sensor=await p.evaluateHandle(()=>(document.querySelector('video')!.srcObject as MediaStream).getVideoTracks()[0]);
        expect(await sensor.evaluate(track=>track.readyState)).toBe('live');
        await admin('revoke');
        await expect.poll(()=>sensor.evaluate(track=>track.readyState)).toBe('ended');
        await expect(p.getByRole('heading',{name:'Connect your home'})).toBeVisible();
        await expect(laptop.getByAltText('Live phone camera')).toHaveCount(0);
        console.log('PASS revocation ends active capture and clears viewer');
      }
      expect(errors).toEqual([]);
      console.log('PASS',label,'profile, camera permission, upload, approved viewer, watch and camera release');
      await p.close();
    }
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(String(e).replace(/[a-f0-9]{32,}/g,'[private]').slice(0,700));process.exitCode=1;});
