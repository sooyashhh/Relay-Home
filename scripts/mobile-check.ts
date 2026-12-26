import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomInt} from 'node:crypto';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import {bridge} from './windows/usb';
import {testService} from './test-service';
import {videoSource} from './camera-fixture';
import {pairWindow} from './demo-session';

const adb=resolve('.relay-cache/android-sdk/platform-tools/adb.exe'),run=promisify(execFile);
const serial='emulator-5580',app='org.relayhome.demo',out=resolve('.relay-cache/mobile');
const device=async(...args:string[])=>(await run(adb,['-s',serial,...args],{timeout:28000,maxBuffer:6*1024*1024})).stdout.trim();
const shell=(...args:string[])=>device('shell',...args);
const input=(...args:string[])=>shell('input',...args);
const tree=async()=>{
  const path='/data/local/tmp/relay-mobile.xml';
  for(let i=0;i<3;i++){
    if((await shell('uiautomator','dump',path).catch(()=>'' )).includes('dumped to:'))return shell('cat',path);
    await wait(300);
  }
  throw Error('Android screen unavailable');
};
async function tap(label:string){
  console.log('Control',label);
  for(let i=0;i<3;i++){
    const xml=await tree();
    const nodes=xml.match(/<node\b[^>]+>/g)??[];
    const node=nodes.find(s=>s.includes('content-desc="'+label+'"'))??nodes.find(s=>s.includes('text="'+label+'"'));
    const m=node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if(m&&+m[4]-Number(m[2])>=32){
      await input('tap',String((+m[1]+ +m[3])>>1),String((+m[2]+ +m[4])>>1));
      await wait(320);
      return;
    }
    if(['Camera code','Watch PIN','Arm watch','Disarm watch'].includes(label))
      await input('swipe','480','1250','480','447','320');
    await wait(500);
  }
  throw Error('Control missing: '+label);
}
async function enter(label:string,value:string,replace=false){
  await tap(label);
  if(replace)await input('keyevent','KEYCODE_MOVE_END',...Array(32).fill('KEYCODE_DEL'));
  await input('text',value);
  await wait(300);
  if(/mInputShown=true|isInputViewShown=true/.test(await shell('dumpsys','input_method')))await input('keyevent','4');
  await wait(400);
}
async function shot(name:string){
  const {stdout}=await run(adb,['-s',serial,'exec-out','screencap','-p'],{encoding:'buffer',maxBuffer:8*1024*1024});
  await writeFile(resolve(out,name+'.png'),stdout);
}
async function screen(text:string){
  await expect.poll(async()=>(await tree()).includes(text),{timeout:30000,message:'Expected '+text}).toBe(true);
}
async function notification(kind:string){
  const notices=await shell('dumpsys','notification');
  expect(notices.split('\n').some(s=>s.includes('NotificationRecord(')&&s.includes('pkg='+app)&&s.includes('id=74')&&s.includes('-'+kind))).toBe(true);
}
async function open(){
  await shell('am','force-stop',app);
  await shell('am','start','-n',app+'/.MainActivity');
  await wait(1800);
  if((await tree()).includes('Open simulation'))await tap('Open simulation');
}
async function main(){
  if((await device('emu','avd','name')).split(/[\r\n]+/)[0]!=='RelayHome35')throw Error('Use the isolated test AVD');
  const camera=await shell('dumpsys','media.camera');
  const {stdout}=await run('powershell.exe',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name LIKE 'qemu%'" | ForEach-Object { $_.CommandLine }`],{windowsHide:true});
  if(!camera.includes('Number of camera devices: 2')||!stdout.split('\n').some(s=>
    s.includes('-avd RelayHome35 -port 5580 ')&&s.includes('-camera-back emulated -camera-front emulated')))
    throw Error('Expected two emulated cameras on the dedicated AVD');
  await mkdir(out,{recursive:true});
  for(const perm of ['CAMERA','POST_NOTIFICATIONS'])await shell('pm','grant',app,'android.permission.'+perm);
  const file=await videoSource(out);
  const host=await testService(1000,4317);
  try{
    const before=await device('reverse','--list');
    const release=await bridge(adb,serial,4317);
    try{
      const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader',
        '--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+file,'--use-fake-ui-for-media-stream','--mute-audio']});
      try{
        const viewer=await pairWindow(browser,host,'viewer',true);
        const exam=await pairWindow(browser,host,'examiner',true);
        const click=(name:string)=>exam.getByRole('button',{name,exact:true}).click({timeout:15000});
        const banner=viewer.locator('.watch-banner');
        const pin=String(randomInt(100000,1000000));
        // A paused simulation gives UIAutomator an idle Android accessibility tree.
        await click('Start demo');
        await exam.getByText('Waiting for you').waitFor({timeout:25000});
        await open();
        if(!process.argv.includes('--camera')){
          await enter('Laptop endpoint',host.url,true);
          await enter('Viewer code',host.code('viewer'));
          await tap('Pair device');
          await tap('Enable alerts');
          await screen('Alerts on');
          console.log('PASS Android paired via loopback reverse, alerts on');
          await click('Theft watch');
          await click('Enable camera');
          await exam.getByLabel('Play local alarm').uncheck();
          const box=exam.locator('input[type=password]');
          await box.fill(pin);
          await expect.poll(()=>exam.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.5);
          await click('Arm watch');
          await expect(banner).toContainText('Item area changed',{timeout:22000});
          await screen('Laptop camera · Item area changed');
          await notification('changed');
          await shot('resident-alert');
          console.log('PASS laptop generated item change -> Android live UI and OS notification');
          await click('Stop camera');
          await screen('Camera feed interrupted');
          await notification('lost');
          console.log('PASS separate loss notification');
          await box.fill(pin);await click('Disarm watch');
          await expect(banner).toHaveCount(0);
          await open();
        }else await click('Theft watch');
        await tap('Phone camera');
        await tap('Enable camera');
        await screen('Live preview');
        await shot('rear');
        await enter('Watch PIN',pin);
        await tap('Arm watch');
        await screen('Phone only');
        await shot('local');
        console.log('PASS rear lens, local arming');
        await input('keyevent','3');
        await wait(2200);
        await shell('am','start','-n',app+'/.MainActivity');
        await screen('Camera feed interrupted');
        await enter('Watch PIN',pin);
        await tap('Disarm watch');
        await screen('Camera off');
        console.log('PASS background stops local feed, PIN disarm');
        await tap('Back');
        if((await tree()).includes('content-desc="Dark"'))await tap('Dark');
        await tap('Phone camera');
        await tap('Rear lens');
        await screen('Front lens');
        await tap('Enable camera');
        await screen('Live preview');
        await shot('front-dark');
        await tap('Link to laptop');
        await click('Link Android camera');
        await enter('Camera endpoint',host.url,true);
        await enter('Camera code',await exam.locator('.camera-code').innerText());
        await enter('Watch PIN',pin);
        await tap('Arm watch');
        await expect(banner).toBeVisible({timeout:12000});
        await screen('Linked to laptop');
        await expect(exam.locator('.guard-stage h2')).toHaveText('Android camera');
        await shot('linked');
        await exam.screenshot({path:resolve(out,'linked-pc.png'),fullPage:true});
        console.log('PASS front lens linked to desktop, camera code consumed');
        await tap('Stop');
        await expect(banner).toContainText('Feed interrupted',{timeout:12000});
        await enter('Watch PIN',pin);
        await tap('Disarm watch');
        await expect(banner).toHaveCount(0);
        await tap('Back');
        await tap('Light');
        console.log('PASS phone loss on desktop and linked PIN disarm');
      }finally{await browser.close();}
    }finally{await release();await shell('am','force-stop',app);}
    expect(await device('reverse','--list')).toBe(before);
    console.log('PASS USB mapping restored');
  }finally{await host.close();}
}
main().catch(e=>{console.error(String(e).split('Call log')[0].replace(/\d{6}/g,'[redacted]'));process.exitCode=1;});
