// Local, non-publishing design checks with a pinned research frame.
// No capture device, notifications, third-party runtime calls or real grants.
import {chromium,expect} from '@playwright/test';
import {createHash,X509Certificate} from 'node:crypto';
import {mkdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {feet} from '../packages/core/src/gate';
import {selectFrames} from './annotated-frames';
import type {PersonBox} from '../packages/core/src/person-tracks';
import {homeFixture} from './home-fixture';

async function run(){
  const dir=resolve('.relay-cache/monitor-layout');
  mkdirSync(dir,{recursive:true});
  const source=resolve('.relay-cache/site28/pp/uid_vid_00169.mp4');
  expect(createHash('sha256').update(readFileSync(source)).digest('hex')).toBe(
    'c43ce30dc4325c985b5bdd9c89535b5a7cdc0c9f02003e3fde6a8d5b63e72416');
  const grid=JSON.parse(readFileSync('.relay-cache/site28/pp/pp169.json','utf8')).indices;
  const trackRows=JSON.parse(readFileSync('.relay-cache/site28/pp/pp169-nano.tracks','utf8'));
  const index=60,boxes:(PersonBox&{tentative:boolean})[]=trackRows[index];
  const strong=feet(boxes.filter(b=>!b.tentative),416,234,true);
  const weak=feet(boxes.filter(b=>b.tentative),416,234);
  expect(strong).toHaveLength(3);expect(weak).toHaveLength(1);
  const sample=(scale:string)=>execFileSync('ffmpeg',['-v','error','-i',source,'-an',
    '-vf','select='+selectFrames([grid[index]])+','+scale,'-frames:v','1','-f','image2pipe','-vcodec','bmp','pipe:1'],{windowsHide:true}).toString('base64');
  const landscape=sample('scale=416:234'),portrait=sample('crop=608:1080,scale=234:416');
  const {host,origin,cert,admin,close}=await homeFixture();
  const trust=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-certificate-errors-spki-list='+trust]});
  try{
    const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    const errors:string[]=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==origin)errors.push('external request');});
    const btn=(name:string)=>p.getByRole('button',{name,exact:true});
    const shot=async(name:string,width:number,height:number)=>{
      await p.setViewportSize({width,height});
      await p.evaluate(async()=>{
        await document.fonts.ready;
        window.scrollTo(0,0);
        document.querySelector('.shell')?.scrollTo(0,0);
      });
      await p.waitForTimeout(360);
      const layout=await p.evaluate(()=>{
        const short=Array.from(document.querySelectorAll('button,summary,select')).filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width>0&&r.height>0&&(r.width<43.9||r.height<43.9);
        }).map(el=>el.getAttribute('aria-label')||el.textContent);
        const img=document.querySelector<HTMLImageElement>('.picture img');
        const ratio=img?Math.abs(img.clientWidth/img.clientHeight-img.naturalWidth/img.naturalHeight):0;
        const shell=document.querySelector('.shell')!;
        const clip=shell.scrollWidth-shell.clientWidth;
        const arm=document.querySelector('.control-deck .main-action')?.getBoundingClientRect();
        const dock=document.querySelector('nav')?.getBoundingClientRect();
        const above=arm&&dock&&innerWidth<940?arm.bottom<=Math.min(shell.getBoundingClientRect().bottom,dock.top):true;
        let font=false;
        document.fonts.forEach(f=>{if(f.family==='Inter'&&f.status==='loaded')font=true;});
        return {short,ratio,width:document.documentElement.scrollWidth,clip,above,font};
      });
      await p.screenshot({path:join(dir,name+'.png')});
      expect(layout.width,name).toBe(width);expect(layout.ratio,name).toBeLessThan(.015);
      expect(layout.short,name).toEqual([]);expect(layout.font).toBe(true);
      expect(layout.clip,name).toBe(0);
      if(name.startsWith('monitor-'))expect(layout.above,name+' primary control below dock').toBe(true);
    };
    await p.goto(origin+'/home/');
    await expect(btn('Connect to hub')).toBeVisible();
    await shot('onboarding-desktop',1366,768);
    await shot('onboarding',390,844);
    const {code}=await (await admin('issue')).json();
    await p.getByLabel('Six-digit browser code').fill(code);await btn('Connect to hub').click();
    await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    await btn('Browser connected').click();
    await shot('standby-desktop',1366,768);
    await shot('standby',390,844);
    let bitmap=landscape,points=strong,tentative=weak,seq=0;
    // Layout-only observation, distinct from the HTTPS inference suite.
    host.radio.registerCamera(async()=>({ready:true,healthy:true,seq:++seq,frameAt:Date.now(),
      points,tentative,fixture:true,connected:true,bitmap}));
    await expect(p.locator('.uncertain')).toBeVisible();
    const first=seq;
    // Faster than the 1100 ms idle poll. Allow local scheduling variation.
    await expect.poll(()=>seq-first,{timeout:3000,intervals:[100]}).toBeGreaterThanOrEqual(4);
    for(const [w,h] of [[390,844],[768,1024],[1366,768],[320,700],[1024,768]])await shot('monitor-'+w,w,h);
    await p.setViewportSize({width:390,height:844});
    await expect(p.getByText(/3 detected/)).toBeVisible();
    // Exercise the zero-confirmed UI state separately from recorded output.
    points=[];
    await expect(p.getByText('No person detected',{exact:true})).toHaveCount(0);
    await expect(p.getByText(/No confirmed person/)).toBeVisible();
    points=strong;
    await expect(p.getByText(/3 detected/)).toBeVisible();
    await btn('Quiet hub').focus();
    await p.keyboard.press('Tab');
    await expect(btn('Arm entrance')).toBeFocused();
    await p.keyboard.press('Tab');
    await expect(btn('Edit entrance')).toBeFocused();
    await btn('Edit entrance').click();
    await shot('editor-desktop',1366,768);
    await shot('editor',390,844);
    await expect(btn('Finish editing')).toBeInViewport({ratio:1});
    await expect(btn('Arm entrance')).toBeInViewport({ratio:1});
    await btn('Finish editing').click();
    await btn('Hide camera overlays').focus();await p.keyboard.press('Enter');
    await expect(p.locator('.gate-overlay')).toHaveCount(0);
    await shot('clear-desktop',1366,768);
    await shot('clear',390,844);
    await btn('Restore camera overlays').click();
    await expect(p.locator('.gate-overlay')).toBeVisible();
    points=[];tentative=[];bitmap=portrait;
    await expect.poll(()=>p.locator('.picture img').evaluate(img=>(img as HTMLImageElement).naturalHeight)).toBe(416);
    await shot('portrait',390,844);
    await p.emulateMedia({reducedMotion:'reduce',contrast:'more'});
    await shot('contrast',768,1024);
    expect(await p.locator('nav').evaluate(el=>getComputedStyle(el).backdropFilter)).toBe('none');
    expect(await btn('SOS').evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
    await btn('SOS').click();
    await expect(p.getByRole('dialog')).toBeVisible();
    await shot('emergency-desktop',1366,768);
    await shot('emergency',390,844);
    await p.keyboard.press('Escape');
    await expect(btn('SOS')).toBeFocused();
    await p.emulateMedia({reducedMotion:'no-preference',contrast:'no-preference'});
    for(const label of ['Activity','Hub','Lab']){
      await btn(label).click();
      await shot(label+'-desktop',1366,768);
      await shot(label,390,844);
    }
    await btn('Home').click();
    const intervals=await p.evaluate(async()=>{
      const samples:number[]=[];
      let last=performance.now();
      for(let i=0;i<60;i++){
        const now=await new Promise<number>(ok=>requestAnimationFrame(ok));
        samples.push(now-last);last=now;
      }
      return samples.slice(1).sort((a,b)=>a-b);
    });
    console.log('Local headless Chrome frame interval p50/p95 ms',intervals[29].toFixed(1),intervals[56].toFixed(1));
    expect(errors).toEqual([]);
    console.log('PASS viewport, touch targets, clear video, reduced motion, opaque surfaces, focus and local assets');
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
