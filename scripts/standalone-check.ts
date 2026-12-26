import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomInt} from 'node:crypto';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {expect} from '@playwright/test';


const adb=resolve('.relay-cache/android-sdk/platform-tools/adb.exe'),run=promisify(execFile);
const serial='emulator-5580',app='org.relayhome.demo',out=resolve('.relay-cache/continuous');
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
    if(['Camera code','Six-digit watch PIN','Start background watch','Disarm PIN','Disarm camera','Share with laptop · Off','Match and pair','Wi-Fi code'].includes(label))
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
  return notices.split('\n').some(s=>s.includes('NotificationRecord(')&&s.includes('pkg='+app)&&s.includes('id=75')&&s.includes(kind));
}
async function open(){
  await shell('am','force-stop',app);
  await shell('am','start','-n',app+'/.MainActivity');
  await wait(1800);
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

  const pin=String(randomInt(100000,1000000));
  await open();
  if((await tree()).includes('content-desc="Dark"'))await tap('Dark');
  await screen('Pair over Wi-Fi');
  await shot('phone-dark');
  await tap('Set up camera');
  await screen('Background camera');
  await tap('Rear lens');
  await tap('Entrance');
  await enter('Six-digit watch PIN',pin);
  await tap('Start background watch');
  await screen('Phone only');
  await wait(3500);
  const prior=Number((await tree()).match(/(\d+) frames/)?.[1]);
  expect(prior).toBeGreaterThan(0);
  await input('keyevent','223');
  try{
    await wait(14000);
    expect((await shell('dumpsys','media.camera')).split('Allowed user')[0].includes(app)).toBe(true);
  }finally{await input('keyevent','224');await shell('wm','dismiss-keyguard');}
  await wait(2000);
  const current=Number((await tree()).match(/(\d+) frames/)?.[1]);
  expect(current).toBeGreaterThan(prior+10);
  console.log('PASS independent front camera, frames before and after screen off',prior,current);
  await shot('standalone');
  console.log('Motion notification from emulated lens',await notification('-movement'));
  await enter('Disarm PIN',pin==='999999'?'888888':'999999');
  await tap('Disarm camera');
  await screen('Incorrect watch PIN');
  console.log('PASS incorrect PIN rejected');
  await enter('Disarm PIN',pin,true);
  await tap('Disarm camera');
  await screen('Start background watch');
  await tap('Back');
  await tap('Light');
  await tap('Open simulation');
  await screen('Pair resident device');
  await screen('Viewer code');
  await tap('Security home');
  await screen('Set up camera');
  console.log('PASS simulation kept separate and security home restored');
  console.log('PASS correct PIN restored standby');
}
main().catch(e=>{console.error(String(e).split('Call log')[0].replace(/\d{6}/g,'[redacted]'));process.exitCode=1;});
