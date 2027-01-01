import {chromium,expect,type Page} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {createHash,X509Certificate} from 'node:crypto';
import {mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {homeFixture} from './home-fixture';
import {examLab} from './exam-lab';
import {pairWindow} from './demo-session';
import {recordingVision} from './windows/vision';

async function check(){
  const dir=mkdtempSync(resolve('.relay-cache/clip-')),worker=join(dir,'vision.cjs'),video=join(dir,'motion.mp4');
  process.env.RELAY_HOME_DATA=dir;
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',target:'node22',
    format:'cjs',external:['onnxruntime-node'],outfile:worker});
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',
    "testsrc2=size=320x180:rate=10:duration=6,negate=enable='mod(floor(n/2),2)'",
    '-c:v','libx264','-pix_fmt','yuv420p','-g','10',video],{windowsHide:true});
  const {origin,host,cert,admin,close}=await homeFixture(),engine=recordingVision(worker);
  host.radio.home.setReview(engine.inspect);
  const trust=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const browser=await chromium.launch({channel:'chrome',args:['--ignore-certificate-errors-spki-list='+trust]});
  const errors:string[]=[],statuses:number[]=[];
  function monitor(p:Page){
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.url().endsWith('/review'))statuses.push(r.status());});
    p.on('request',r=>{
      if(r.method()!=='POST'||r.url().endsWith('/review'))return;
      if(!r.url().endsWith('/home/api')||!r.postData()?.includes('"read"'))errors.push('unrelated POST '+new URL(r.url()).pathname);
    });
  }
  async function shot(p:Page,name:string){
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await p.screenshot({path:resolve('.relay-cache/clip-'+name+'.png'),fullPage:true});
  }
  try{
    const lab=await examLab();
    try{
      const offline=await browser.newPage();
      monitor(offline);
      await offline.goto(lab.url+'#recording');
      await offline.getByLabel('CCTV video',{exact:true}).setInputFiles(video);
      await expect(offline.locator('.clip option[value=entry]')).toHaveJSProperty('disabled',true);
      await expect(offline.getByLabel(/Also check people/)).toHaveCount(0);
      await offline.getByRole('button',{name:'Run test'}).click();
      await expect(offline.locator('.clip-events button')).toHaveCount(1);
      await offline.close();
    }finally{lab.close();}
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await p.goto(origin+'/home/');
    const post=(family=false,size=16,at=0)=>p.evaluate(async({family,size,at})=>(await fetch('/home/review',{method:'POST',headers:{
      'X-Relay-Home':'1','Content-Type':'application/octet-stream','X-Review-Id':crypto.randomUUID(),
      'X-Review-Time':String(at),'X-Review-Profile':'Away','X-Review-Family':family?'1':'0'},
      body:new Uint8Array(size)})).status,{family,size,at});
    expect(await post()).toBe(401);
    await p.getByLabel('Six-digit browser code').fill((await (await admin('issue')).json()).code);
    const btn=(name:string,page=p)=>page.getByRole('button',{name,exact:true});
    await btn('Connect to hub').click();
    await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    expect(await post(true)).toBe(403);
    expect(await post()).toBe(400);
    monitor(p);
    await btn('Lab').click();await btn('Recording').click();
    await expect(btn('Choose CCTV video')).toBeVisible();
    await shot(p,'start');
    const input=p.getByLabel('CCTV video',{exact:true});
    await input.setInputFiles({name:'invalid.mp4',mimeType:'video/mp4',buffer:Buffer.from('invalid')});
    await expect(p.locator('.clip [role=alert]')).toContainText('cannot decode');
    await btn('Close video').click();
    await input.setInputFiles(video);
    await expect(btn('Run test')).toBeEnabled();
    await shot(p,'phone');
    await btn('Run test').click();
    await expect(btn('Test another mode')).toBeVisible();
    expect(statuses.length).toBe(0);
    await p.locator('.clip-events button').first().click();
    await btn('Acknowledge test').click();
    await expect(btn('Acknowledged')).toBeDisabled();
    await shot(p,'events');
    await btn('Test another mode').click();
    for(const mode of ['item','door','window','motion']){
      await p.locator('.clip select').first().selectOption(mode);
      await btn('Position area').click();await p.locator('.clip .phone-area').click();
      await btn('Finish positioning').click();await btn('Run test').click();
      await expect(btn('Test another mode')).toBeVisible();
      await btn('Test another mode').click();
    }
    await btn('Close video').click();
    await input.setInputFiles(resolve('.relay-cache/site28/pp/uid_vid_00063.mp4'));
    await p.locator('.clip select').first().selectOption('entry');
    await p.setViewportSize({width:820,height:1050});
    await btn('Edit entrance').click();await btn('Flip direction').click();
    await shot(p,'tablet');await btn('Finish positioning').click();
    await btn('Run test').click();
    await expect(btn('Test another mode').or(p.locator('.clip [role=alert]'))).toBeVisible({timeout:60000});
    console.log('PP63',statuses.length,statuses.at(-1),await p.locator('.clip').innerText());
    expect(statuses).toEqual(Array(75).fill(200));
    await expect(p.locator('.clip-events button')).toHaveCount(2);
    await p.locator('.clip-events button').first().click();
    await expect(p.locator('.clip-alert')).toContainText('Track');
    await shot(p,'entry');
    await btn('Close video').click();await btn('Home').click();
    await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible();
    const desktop=await pairWindow(browser,host,'examiner',true,async d=>{
      await d.exposeFunction('relayHome',async()=>({enabled:false}));
    });
    monitor(desktop);
    await shot(desktop,'home');
    await btn('Test recorded CCTV',desktop).click();
    await desktop.getByLabel('CCTV video',{exact:true}).setInputFiles(video);
    await desktop.getByLabel(/Also check people/).check();
    await desktop.locator('.clip summary').click();
    await desktop.getByLabel('End time in seconds').fill('2');
    await desktop.getByLabel(/Play a short test tone/).check();
    await shot(desktop,'desktop');
    await btn('Run test',desktop).click();
    await expect(btn('Test another mode',desktop)).toBeVisible({timeout:20000});
    expect(statuses).toEqual(Array(85).fill(200));
    await btn('Test another mode',desktop).click();
    await btn('Run test',desktop).click();
    await btn('Cancel test',desktop).click();
    await expect(btn('Run test',desktop)).toBeEnabled();
    await btn('Close video',desktop).click();
    await btn('Back to security home',desktop).click();
    expect(errors).toEqual([]);
    expect(host.radio.read().events).toEqual([]);
    expect(host.radio.read().id).toBeNull();
    const pixels=416*416*4;
    expect(await post(false,pixels,200)).toBe(409);
    // Deliberately arm only the isolated replay fixture, after verifying clean state.
    const pin=String(Math.floor(Math.random()*900000)+100000);
    const {id}=await host.radio.desktop({action:'arm',mode:'motion',pin});
    try{
      expect(await post(false,pixels)).toBe(409);
      expect(host.radio.read().id).toBe(id);
      expect(host.radio.read().alarm).toBeNull();
    }finally{await host.radio.desktop({action:'disarm',id,pin});}
    expect((await admin('revoke')).ok).toBe(true);
    expect(await post(false,pixels)).toBe(401);
    console.log('PASS no history writes, rejected stale scan, armed watch and revoked grant');
    console.log('PASS PWA and desktop recording, six modes, local tone, acknowledgment, cancel, protected AI, no live command');
  }finally{engine.close();await browser.close();await close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
