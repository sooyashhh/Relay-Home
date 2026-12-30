import {chromium,expect} from '@playwright/test';
import {createHash,X509Certificate} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {homeFixture} from './home-fixture';
import {defaultGate} from '@relay/core';

async function run(){
  const dir=resolve('.relay-cache/pwa');
  await mkdir(dir,{recursive:true});
  const {host,origin,admin,close,cert}=await homeFixture();
  const spki=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+spki]});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
    const click=(name:string)=>p.getByRole('button',{name,exact:true}).click({timeout:7000});
    const shot=async(name:string,width=390)=>{
      await p.setViewportSize({width,height:width===390?844:768});
      await expect.poll(()=>p.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      const coverage=name.startsWith('crowded')||name==='paused';
      if(name.startsWith('crowded')){
        const warning=p.getByText('Some people may be missed. Check the live video.',{exact:true});
        await expect(warning).toBeInViewport({ratio:1});
        const bounds=await warning.boundingBox(),nav=await p.locator('nav').boundingBox();
        if(width===390)expect(bounds!.y+bounds!.height).toBeLessThan(nav!.y);
      }
      if(name.startsWith('incident')){
        const detail=p.getByRole('dialog',{name:'Incident details'});
        await detail.evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished));});
        await expect(detail).toHaveCSS('opacity','1');
      }
      await p.screenshot({path:join(dir,name+'.png'),fullPage:!coverage});
    };
    await p.goto(origin+'/home/');
    await expect(p.getByRole('heading',{name:'Connect your home'})).toBeVisible();
    await expect.poll(()=>p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.active)).toBe(true);
    await shot('connect');
    const {code}=await (await admin('issue')).json();
    await p.getByLabel('Six-digit browser code').fill(code);await click('Connect to hub');
    await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    const outsider=await browser.newPage();await outsider.goto(origin+'/home/');
    await expect(outsider.getByRole('heading',{name:'Connect your home'})).toBeVisible();await outsider.close();
    const radio=host.radio;
    const alarms:string[]=[];
    radio.home.setAlarm(mode=>{alarms.push(mode);return 'Test receiver';});
    const t=Date.now();await radio.home.samplePower('ac',t);await radio.home.samplePower('ac',t+3001);
    const image=(await readFile(resolve('apps/web/home/public/icon-512.png'))).toString('base64');
    // Deliberately use a non-camera graphic. Real decoding and inference are
    // verified separately in test:rtsp, including a real preview bitmap.
    let seq=0,healthy=true,people=0,limited=false;
    radio.registerCamera(async body=>{
      const c=body as {action:string;pin:string};
      if(c.action==='arm')return radio.desktop({action:'arm',mode:'motion',pin:c.pin,directional:true,input:'rtsp'});
      const points=Array.from({length:people},(_,i)=>({x:.14+(i%4)*.23,y:.24+Math.floor(i/4)*.26,confidence:.9}));
      return {ready:true,healthy,limited,seq:++seq,frameAt:Date.now(),points,fixture:true,
        gate:radio.read().id?defaultGate:undefined,connected:true,bitmap:image};
    });
    await expect(p.getByText('AC connected')).toBeVisible();
    await click('Browser connected');
    await expect(p.getByText('No person detected',{exact:true})).toBeVisible();
    people=12;
    const warning=p.getByText('Some people may be missed. Check the live video.',{exact:true});
    await expect(warning).toBeVisible();
    await expect(p.getByText('12 detected',{exact:true})).toHaveCount(0);
    await shot('crowded');
    people=11;limited=true;
    await shot('crowded-desktop',1366);
    await expect(warning).toBeVisible();
    healthy=false;people=0;
    await expect(p.getByText('Analysis unavailable',{exact:true})).toBeVisible();
    await expect(warning).toHaveCount(0);
    await expect(p.getByText('0 detected',{exact:true})).toHaveCount(0);
    await expect(p.getByRole('button',{name:'Arm entrance'})).toBeDisabled();
    await shot('paused');
    healthy=true;limited=false;people=1;
    await expect(p.getByText('1 detected',{exact:true})).toBeVisible();
    people=0;
    await expect(p.getByText('No person detected',{exact:true})).toBeVisible();
    console.log('PASS full list, retained warning, paused analysis and normal recovery');
    await click('Edit entrance');
    const tips=p.getByText('Check camera placement',{exact:true});
    await tips.focus();await p.keyboard.press('Enter');
    await expect(p.getByText(/Include the approach/)).toBeVisible();
    await shot('placement',320);
    await p.keyboard.press('Enter');
    await p.setViewportSize({width:390,height:844});
    await click('Full height');
    await expect(p.getByRole('button',{name:'Full height'})).toHaveAttribute('aria-pressed','true');
    await shot('height-mobile');
    await shot('height-desktop',1366);
    await click('Flip direction');
    await expect(p.locator('.gate-overlay polygon')).toHaveAttribute('points','50,0 0,0 0,100 50,100');
    await click('Reset');
    await expect(p.getByRole('button',{name:'Full height'})).toHaveAttribute('aria-pressed','false');
    await p.setViewportSize({width:390,height:844});
    await click('Quiet hub');
    await click('Arm entrance');
    await expect(p.getByLabel('Play a sound on the hub')).not.toBeChecked();
    await expect(p.getByRole('dialog',{name:'Arm entrance'})).toBeVisible();
    await p.keyboard.press('Escape');
    await expect(p.getByRole('button',{name:'Arm entrance',exact:true})).toBeFocused();
    await click('Arm entrance');await p.getByLabel('Set a six-digit PIN').fill('264818');await click('Confirm arm');
    await expect(p.getByRole('heading',{name:'Armed',exact:true})).toBeVisible();
    await expect.poll(()=>radio.read().id).toBeTruthy();
    const id=radio.read().id;
    const pulse={action:'pulse',id,percent:0,signal:'intrusion',crossing:{trackId:8,ordinal:1,confidence:.94}};
    await radio.desktop(pulse);await radio.desktop(pulse);
    const heartbeat=setInterval(()=>void radio.desktop({action:'pulse',id,percent:0,signal:null,fresh:true}).catch(()=>{}),750);
    try{
      await expect(p.getByRole('heading',{name:'Entry detected'})).toBeVisible();
      await p.locator('.activity .row').first().click();await expect(p.getByRole('dialog',{name:'Incident details'})).toBeVisible();
      await expect(p.getByText(/Two people passing/)).toBeVisible();
      await shot('incident-desktop',1366);await shot('incident');await shot('incident-small',320);
      await expect.poll(()=>p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
      await expect.poll(()=>p.locator('dialog').evaluate(d=>d.getBoundingClientRect().width)).toBe(320);
      await p.setViewportSize({width:390,height:844});
      await click('Acknowledge');await expect(p.getByRole('heading',{name:'Acknowledged'})).toBeVisible();
      expect(radio.read().id).toBe(id);
      await click('Lab');await click('SOS');
      await expect(p.getByText(/This action is live, even in Lab/)).toBeVisible();
      await click('Silent SOS');await expect.poll(()=>alarms).toEqual(['silent']);
      const feedback=p.getByRole('button',{name:/SOS requested · Initial status · Test receiver/});
      await expect(feedback).toBeInViewport({ratio:1});
      await feedback.click();
      await click('Run entry & overload drill');
      await expect(p.getByText('Simulated · Overcurrent trip')).toBeVisible();
      await expect(p.getByText('Tripped · Overcurrent')).toBeVisible();
      await expect(p.getByText(/Replay · One inward/)).toBeVisible();
      await shot('lab');await shot('lab-wide',1366);
      await click('Restore normal load');await click('Reset breaker');
      await expect(p.getByText('Closed',{exact:true})).toBeVisible();
      expect((await radio.incidents()).length).toBe(1);expect(alarms).toEqual(['silent']);
      await click('3D home');
      await expect(p.locator('.practice .plan[aria-busy="false"] canvas')).toBeVisible({timeout:20000});
      await click('Kitchen');await click('Check Kitchen');
      await expect(p.getByText(/Look for the exterior door/)).toBeVisible();
      await click('Living & dining');await click('Check Living & dining');
      await expect(p.getByText(/Correct. The entrance/)).toBeVisible();
      await shot('practice',1366);await click('Night view');await shot('practice-phone');
      await click('Electrical lab');await click('Hub');
      await p.getByText('Install on iPhone').click();
      await expect(p.getByText(/In Safari, tap Share/)).toBeVisible();
      await shot('devices-desktop',1366);await shot('devices');
      await click('Home');await click('Disarm watch');await p.getByLabel('Watch PIN').fill('264818');await click('Confirm disarm');
      await expect.poll(()=>radio.read().id).toBeNull();
    }finally{clearInterval(heartbeat);}
    // A separate local controller stops monitoring while the owner enters a PIN.
    await click('Arm entrance');await p.getByLabel('Set a six-digit PIN').fill('264818');await click('Confirm arm');
    await click('Disarm watch');await p.getByLabel('Watch PIN').fill('264818');
    await radio.desktop({action:'disarm',id:radio.read().id,pin:'264818'});
    await expect(p.getByRole('dialog')).toHaveCount(0);
    await expect(p.getByText(/The watch changed/)).toBeVisible();
    radio.registerCamera(undefined);
    await expect(p.getByText('No camera streaming')).toBeVisible();
    await p.locator('button.banner').first().click();
    await shot('desktop',1366);await shot('mobile');
    const cache=await p.evaluate(async()=>Promise.all((await caches.keys()).map(async name=>
      (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname))));
    expect(cache.flat()).toContain('/home/');
    expect(cache.flat()).toContain('/home/assets/Inter-OFL.txt');
    expect(cache.flat().some(path=>path.endsWith('.woff2'))).toBe(true);
    expect(cache.flat().every(path=>/^\/home\/(assets\/[^/]+|manifest\.webmanifest|icon-\d+\.png)?$/.test(path))).toBe(true);
    await p.context().setOffline(true);
    await expect(p.getByRole('heading',{name:'Hub offline'})).toBeVisible();
    await expect(p.getByRole('button',{name:'SOS'})).toBeDisabled();
    await p.reload();await expect(p.getByRole('button',{name:'Open offline lab'})).toBeVisible();
    await expect(p.getByText('Person entered the protected area')).toHaveCount(0);
    await click('Open offline lab');await expect(p.getByText('Simulation only')).toBeVisible();
    await p.context().setOffline(false);await click('Home');
    await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    await admin('revoke');await expect(p.getByRole('heading',{name:'Connect your home'})).toBeVisible();
    expect(errors).toEqual([]);
    console.log('PASS HTTPS PWA, two profiles, controls, SOS stub, incident, lab, offline reload, cache isolation, reconnect, revoke');
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
