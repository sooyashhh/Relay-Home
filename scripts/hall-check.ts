import {chromium,expect} from '@playwright/test';
import {createHash,X509Certificate} from 'node:crypto';
import {readFileSync,mkdirSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve,join} from 'node:path';
import {checkReleaseRecording} from './release-check';
import {homeFixture} from './home-fixture';

async function run(){
  const dir=resolve('.relay-cache/hall-test');
  mkdirSync(dir,{recursive:true});
  const file=resolve('.relay-cache/site28/pp/uid_vid_00063.mp4');
  expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(
    'df92f0e3f5917f80f9cc99db0de0e237897f55d317c9c485b974eb6f9c618ff8');
  const {stdout}=await promisify(execFile)(process.execPath,['--import','tsx','scripts/hall-review.ts',file],{windowsHide:true});
  const name=stdout.match(/recorded-\d+\.relay\.json/)?.[0];
  expect(name).toBeTruthy();
  const report=resolve('.relay-cache/hall',name!);
  const data=JSON.parse(readFileSync(report,'utf8'));
  expect(data.frames.length).toBe(75);
  if(process.env.RELAY_EXAM_RELEASE)await checkReleaseRecording(file,report);
  const {host,origin,cert,close}=await homeFixture();
  const trust=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-certificate-errors-spki-list='+trust]});
  try{
    const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    const errors:string[]=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{
      if(r.url().startsWith('http')&&(new URL(r.url()).origin!==origin||r.postDataBuffer()&&
        (r.postDataBuffer()!.length>3072||!r.postData()?.includes('"read"'))))errors.push('unexpected request');
    });
    const btn=(name:string)=>p.getByRole('button',{name,exact:true});
    const shot=async(name:string,w=390,h=844)=>{
      await p.setViewportSize({width:w,height:h});
      await p.evaluate(()=>{window.scrollTo(0,0);document.querySelector('.shell')?.scrollTo(0,0);});
      await p.waitForTimeout(350);
      await p.screenshot({path:join(dir,name+'.png')});
      const fit=await p.evaluate(()=>[document.documentElement,...Array.from(document.querySelectorAll('.shell,.recorded,.lab,.review-grid,.review-grid .panel'))]
        .every(e=>e.scrollWidth<=e.clientWidth+1));
      expect(fit,name).toBe(true);
    };
    await p.goto(origin+'/home/');
    await expect(btn('Connect to hub')).toBeVisible();
    await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
    await p.context().setOffline(true);
    await p.reload();
    await btn('Open offline lab').click();
    await btn('Recording').click();
    await shot('empty');
    const picker=p.getByLabel('Recording and analysis files');
    const bad=join(dir,'wrong.relay.json');
    const {writeFile}=await import('node:fs/promises');
    await writeFile(bad,JSON.stringify({...data,hashes:data.hashes.map(()=> '0'.repeat(64))}));
    await picker.setInputFiles([file,bad]);
    await expect(p.getByText(/do not match/)).toBeVisible();
    await picker.setInputFiles([file]);
    await expect(btn('Choose analysis file')).toBeVisible();
    await picker.setInputFiles([report]);
    await expect(btn('Play')).toBeEnabled({timeout:30000});
    await expect(p.getByText(/inward crossings/)).toHaveCount(0);
    await btn('Adjust line and zone').click();
    await shot('edit',320,700);
    await btn('Finish positioning').click();
    await p.getByLabel('Known entries in seconds').fill('20');
    await expect(btn('Reveal analysis')).toBeDisabled();
    await p.getByLabel('Known entries in seconds').fill('');
    await btn('Reveal analysis').click();
    await expect(p.getByText('4 inward crossings')).toBeVisible();
    await expect(p.getByText(/Unscored/)).toBeVisible();
    await p.locator('.event-list button').first().click();
    await expect(p.getByText(/Inward crossing ·/)).toBeVisible();
    await shot('recorded',390,844);await shot('tablet',768,1024);await shot('desktop',1366,768);
    await btn('Clear view').click();await expect(p.locator('.gate-overlay')).toHaveCount(0);
    await btn('Show overlays').click();
    await btn('Play').click();await expect(btn('Pause')).toBeVisible();
    await expect.poll(()=>p.locator('.review-film video').evaluate(v=>(v as HTMLVideoElement).currentTime)).toBeGreaterThan(3);
    await btn('Pause').click();
    await btn('Review setup').click();
    await p.getByLabel('Known entries in seconds').fill('none');
    await btn('Reveal analysis').click();
    await expect(p.getByText('0 matched · 4 extra · 0 missed')).toBeVisible();
    await expect(p.getByText(/Exploratory replay/)).toBeVisible();
    await btn('Close recording').click();
    await expect(p.locator('.review-film video')).toHaveCount(0);
    expect(host.radio.read().id).toBeNull();
    expect(await host.radio.incidents()).toEqual([]);
    expect(errors).toEqual([]);
    console.log('PASS offline recorded review, hash mismatch, 75 CPU frames, four entry events, blind setup, seeks, scoring and no dispatch');
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
