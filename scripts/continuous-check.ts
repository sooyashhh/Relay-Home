import {wireless} from './windows/wireless';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomInt} from 'node:crypto';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {expect} from '@playwright/test';
import {testService} from './test-service';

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

  const host=await testService();
  let hub:Awaited<ReturnType<typeof wireless>>|undefined;
  const wake=async()=>{await input('keyevent','224');await shell('wm','dismiss-keyguard');};
  const resume=async()=>{await shell('am','start','-n',app+'/.MainActivity');await wait(1800);};
  const service=async(name:string)=>(await shell('dumpsys','activity','services',app)).includes('isForeground=true')&&
    (await shell('dumpsys','activity','services',app)).includes('.'+name);
  const waitNotification=(key:string)=>expect.poll(()=>notification(key),{timeout:24000}).toBe(true);
  const timed=async(label:string,work:()=>Promise<unknown>)=>{
    const start=performance.now();
    await work();
    console.log('Observed',label,Math.round(performance.now()-start),'ms including device polling');
  };
  try{
    hub=await wireless(out,'127.0.0.1',host.radio);
    const challenge=hub.issue();
    const post=async(path:string,data:object,token='')=>{
      const result=await fetch(host.url+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
      expect(result.ok).toBe(true);
      return result.json();
    };
    const owner=(await post('pair',{code:host.code('examiner'),role:'examiner'})).token;
    const pin=String(randomInt(100000,1000000));
    await wake();
    await open();
    await screen('Open simulation');
    if((await tree()).includes('content-desc="Wi-Fi alerts"')){
      await tap('Wi-Fi alerts');await tap('Remove connection');await tap('Forget laptop');await tap('Back');
    }
    await screen('Pair over Wi-Fi');
    expect((await tree()).includes('Laptop endpoint')).toBe(false);
    await shot('home');
    await tap('Pair over Wi-Fi');
    await shot('address');
    await enter('Laptop IP address','10.0.2.2');
    await tap('Check laptop');
    await screen(challenge.fingerprint.match(/.{4}/g)!.join(' '));
    await enter('Wi-Fi code',challenge.code);
    await tap('Match and pair');
    await screen('Connected');
    await shot('connected');
    console.log('PASS TLS identity and pairing without ADB reverse');
    await input('keyevent','3');
    await input('keyevent','223');
    await wait(1800);
    await hub.night(true);
    await timed('test notification receipt',async()=>{
      hub!.testAlert();
      await waitNotification('tag=check-');
      await expect.poll(()=>hub!.health().test,{timeout:20000}).toBe('confirmed');
    });
    expect(host.radio.read().events).toEqual([]);
    console.log('PASS labeled test notification on locked screen with receipt and no incident');
    const {id}=await post('watch',{action:'arm',mode:'item',pin},owner);
    for(const signal of ['changed','lost']){
      await timed(signal,async()=>{
        await post('watch',{action:'pulse',id,signal,percent:signal==='changed'?61:0},owner);
        await waitNotification(id+'-'+signal);
      });
    }
    await post('watch',{action:'disarm',id,pin},owner);
    expect(hub.health().night?.state).toBe('running');
    expect(hub.health().night!.polls).toBeGreaterThanOrEqual(2);
    console.log('PASS short foreground service check-in sample',hub.health().night?.polls,'polls');
    console.log('PASS locked-screen OS notifications for changed and lost');
    await hub.close();hub=undefined;
    await timed('disconnected',()=>waitNotification('tag=link'));
    // A complete event while disconnected must be caught up once trust is restored.
    const during=await post('watch',{action:'arm',mode:'motion',pin},owner);
    await post('watch',{action:'pulse',id:during.id,signal:'movement',percent:43},owner);
    await post('watch',{action:'disarm',id:during.id,pin},owner);
    expect(await notification(during.id+'-movement')).toBe(false);
    hub=await wireless(out,'127.0.0.1',host.radio);
    expect(hub.health().night?.state).toBe('interrupted');
    await timed('catch-up',()=>waitNotification(during.id+'-movement'));
    await expect.poll(()=>notification('tag=link'),{timeout:12000}).toBe(false);
    await wake();await resume();
    if((await tree()).includes('Open simulation'))await tap('Wi-Fi alerts');
    await screen('Connected');
    console.log('PASS offline alert, restored trust after restart');
    const camera=(await post('watch/link',{},owner)).code;
    await tap('Set up camera');
    await tap('Share with laptop · Off');
    await enter('Camera code',camera);
    await enter('Six-digit watch PIN',pin);
    await tap('Start background watch');
    await screen('Watch armed');
    await screen('Linked to laptop');
    await shot('armed');
    const active=host.radio.read();
    expect(active.source).toBe('phone');
    expect(active.feedLost).toBe(false);
    await input('keyevent','187');await wait(1600);
    await input('swipe','360','945','360','100','300');
    await wait(1900);
    const removed=!(await shell('dumpsys','activity','activities')).includes(app+'/.MainActivity');
    console.log('Activity absent after swipe',removed);
    await input('keyevent','223');
    await wait(11500);
    expect(await service('CameraGuard')).toBe(true);
    expect(await service('AlertLink')).toBe(true);
    expect(host.radio.read().feedLost).toBe(false);
    expect(host.radio.read().id).toBe(active.id);
    expect((await shell('dumpsys','media.camera')).split('Allowed user')[0].includes(app)).toBe(true);
    console.log('PASS background native capture and linked heartbeats while screen off');
    await wake();await resume();
    if((await tree()).includes('Open simulation'))await tap('Manage watch');
    await screen('Linked to laptop');
    await enter('Disarm PIN',pin);
    await tap('Disarm camera');
    await expect.poll(()=>host.radio.read().id).toBeNull();
    await wait(1500);
    expect(await service('CameraGuard')).toBe(false);
    console.log('PASS disarmed from reopened app');
    if(process.argv.includes('--reboot')){
      console.log('Rebooting isolated AVD');
      await device('reboot');
      await wait(10000);
      await expect.poll(async()=>await shell('getprop','sys.boot_completed').catch(()=>''),{timeout:180000,intervals:[3000]}).toBe('1');
      await wake();
      await expect.poll(()=>service('AlertLink'),{timeout:45000}).toBe(true);
      expect(await service('CameraGuard')).toBe(false);
      const next=await post('watch',{action:'arm',mode:'motion',pin},owner);
      await post('watch',{action:'pulse',id:next.id,signal:'movement',percent:15},owner);
      await waitNotification(next.id+'-movement');
      await post('watch',{action:'disarm',id:next.id,pin},owner);
      console.log('PASS Android boot, listener restored and OS alert received without opening app');
    }
    await wake();await resume();
    if((await tree()).includes('Background camera'))await tap('Back');
    if((await tree()).includes('Open simulation'))await tap('Wi-Fi alerts');
    await hub.close(true);
    hub=await wireless(out,'127.0.0.1',host.radio);
    await timed('revocation',()=>screen('Access revoked'));
    await waitNotification('tag=link');
    const revoked=await post('watch',{action:'arm',mode:'motion',pin},owner);
    await post('watch',{action:'pulse',id:revoked.id,signal:'movement',percent:30},owner);
    await post('watch',{action:'disarm',id:revoked.id,pin},owner);
    await wait(7500);
    expect(await notification(revoked.id+'-movement')).toBe(false);
    console.log('PASS receiver detected revocation and did not receive the next event');
    await tap('Remove connection');
    await screen('Forget this laptop?');
    await tap('Forget laptop');
    await screen('Pair over Wi-Fi');
    console.log('PASS unpair');
    expect(removed).toBe(true);
  }finally{
    await wake().catch(()=>{});
    await hub?.close(true);
    await host.close();
  }
}
main().catch(e=>{console.error(String(e).split('Call log')[0].replace(/\d{6}/g,'[redacted]'));process.exitCode=1;});
