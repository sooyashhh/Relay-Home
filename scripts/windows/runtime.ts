import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import { resolve, join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as wait } from 'node:timers/promises';
import { mongo } from 'mongoose';
import { chromium, type Browser, type Page } from 'playwright-core';
import { localSession, pairWindow } from '../demo-session';
import {checkPhone} from './phone-check';
import {connectUsb} from './usb';
import {interfaces,privateAdapter,wireless} from './wireless';
import {background} from './background';
import {networkCamera} from './rtsp';
import {lanPhone} from './lan';
import {managedPhone,startHomeListener,startPrivatePhone} from './home-listener';
import {localVision,recordingVision} from './vision';
import {incidentPhotos} from './photos';
import {internetAlerts} from './internet-alerts';
import {captureChoices,profiles} from '../../packages/core/src/protection';
import type {VisionRequest} from '../../packages/core/src/camera-sample';

const check = process.argv.includes('--check');
const automatic=process.argv.includes('--auto');
let channelUsed='chrome';
const data = process.env.RELAY_HOME_DATA!;
const input = createInterface({input:process.stdin});
let finish!: () => void;
const stopped = new Promise<void>(resolve => {finish = resolve;});
input.once('close',finish);
input.on('line',command => {if (command==='quit') finish();});

async function freePort(prefer=0): Promise<number> {
  const socket = createServer();
  socket.listen(prefer,'127.0.0.1');
  try {await once(socket,'listening');}
  catch(error) {
    if (prefer && (error as NodeJS.ErrnoException).code==='EADDRINUSE') return freePort();
    throw error;
  }
  const port = (socket.address() as AddressInfo).port;
  await new Promise<void>(resolve => socket.close(()=>resolve()));
  return port;
}

async function database() {
  const dir = join(data,'database');
  await mkdir(dir,{recursive:true});
  const port = await freePort();
  const uri = 'mongodb://127.0.0.1:'+port+'/relay_hands_on?directConnection=true';
  const child = spawn(resolve('mongodb/mongod.exe'),[
    '--dbpath',dir,'--port',String(port),'--bind_ip','127.0.0.1',
    '--logpath',join(data,'mongo.log'),'--wiredTigerCacheSizeGB','0.25',
    '--setParameter','diagnosticDataCollectionEnabled=false',
  ],{windowsHide:true,stdio:'ignore'});
  const exited = new Promise<void>(resolve => {
    child.once('error',()=>resolve());
    child.once('exit',()=>resolve());
  });
  const client = new mongo.MongoClient(uri,{serverSelectionTimeoutMS:45000, socketTimeoutMS:5000});
  const admin = client.db('admin');
  let owned = false;
  async function close() {
    if (owned && child.exitCode===null) {
      // A normal MongoDB shutdown closes the transport before replying.
      await admin.command({shutdown:1, force:true}).catch(()=>undefined);
    }
    await client.close();
    if (child.exitCode===null && child.pid) {
      const exitedNormally = await Promise.race([exited.then(()=>true),wait(15000,false,{ref:false})]);
      if (!exitedNormally && child.exitCode===null) child.kill();
    }
    await exited;
  }
  try {
    const status = await Promise.race([admin.command({serverStatus:1}),exited]);
    if (!status || !child.pid || Number(status.pid)!==child.pid) {
      throw new Error('The private database could not start. See mongo.log in the Relay Home data folder.');
    }
    owned=true;
    return {uri,close,exited};
  } catch (e) {await close(); throw e;}
}

async function openBrowser() {
  const channels = check && process.argv.includes('--edge') ? ['msedge'] : ['chrome','msedge'];
  for (const channel of channels) {
    try {
      const browser = await chromium.launch({channel,headless:check,handleSIGINT:false,
        args:check?['--enable-unsafe-swiftshader']:[]});
      channelUsed=channel;
      console.log('BROWSER '+channel);
      return browser;
    } catch { /* Try the other installed Windows browser. */ }
  }
  throw new Error('Relay Home could not open Chrome or Microsoft Edge. Check that one is installed.');
}

type Host = Awaited<ReturnType<typeof localSession>>;
async function verify(host:Host, viewer:Page, examiner:Page) {
  const health = await fetch(host.url+'/health');
  if (!health.ok || (await health.json()).status!=='ready') throw new Error('Health check failed');
  const stateFile = join(data,'last-check.txt');
  const previous = await readFile(stateFile,'utf8').catch(()=>'');
  const runId = viewer.locator('aside > code');
  if (previous) {
    if ((await runId.innerText())!==previous) throw new Error('Previously saved session missing');
    console.log('RESTORED '+previous);
  }
  await examiner.getByRole('button',{name:'Start demo',exact:true}).click();
  await examiner.getByText('Waiting for you').waitFor({timeout:25000});
  await examiner.getByRole('button',{name:'Increase smoke index'}).click();
  await examiner.getByRole('button',{name:'Send reading · 45'}).click();
  await examiner.getByRole('button',{name:'Watch recovery'}).waitFor();
  await examiner.locator('.demo-receipts b').filter({hasText:/ms/}).waitFor();
  const incident = await viewer.locator('.incident code').innerText();
  if (!incident || !(await examiner.locator('.demo-outcome').innerText()).includes(incident.slice(0,8)))
    throw new Error('Examiner and resident incident mismatch');
  await examiner.screenshot({path:join(data,'check.png'),fullPage:true});
  await examiner.getByRole('button',{name:'End drill'}).click();
  await examiner.getByRole('button',{name:'Return to routine'}).click();
  await viewer.locator('.status').filter({hasText:'routine'}).waitFor();
  await examiner.getByRole('button',{name:'3D home',exact:true}).click();
  await examiner.locator('.tour img').evaluate((image:HTMLImageElement)=>image.decode());
  await examiner.getByRole('button',{name:'Explore in 3D'}).click();
  await examiner.locator('.tour canvas').waitFor();
  await examiner.getByRole('button',{name:'Back to live view'}).click();
  await examiner.getByRole('button',{name:'Free play',exact:true}).click();
  const step = async (name:string,n:number)=>{
    await examiner.getByRole('button',{name,exact:true}).click();
    await examiner.locator('.demo-caption>span').filter({hasText:'Observation '+n}).waitFor({state:'attached'});
  };
  await step('Open door',2);
  await step('Walk in',3);
  await step('Take parcel',4);
  await step('+1 s',5);
  await step('+1 s',6);
  await viewer.locator('.incident').filter({hasText:'Possible unauthorized entry'}).waitFor();
  const savedId=await runId.innerText();
  await examiner.getByRole('button',{name:'Finish free play'}).click();
  await examiner.getByRole('button',{name:'Return to routine'}).click();
  await viewer.locator('.status').filter({hasText:'routine'}).waitFor();
  console.log('PASS 3D free play, door, parcel and resident warning');
  await viewer.getByRole('button',{name:'Run history'}).click();
  await viewer.getByRole('button',{name:'View saved run in 3D '+savedId.slice(0,8),exact:true}).click();
  await viewer.locator('.tour .recorded canvas').waitFor();
  const review=viewer.getByLabel('Review observation');
  if (await review.inputValue()!=='0' || (await viewer.locator('.tour').innerText()).includes('Possible unauthorized entry'))
    throw new Error('Saved replay did not start before the alert');
  await review.press('End');
  await viewer.locator('.tour .demo-outcome').filter({hasText:'Possible unauthorized entry'}).waitFor();
  await viewer.getByRole('button',{name:'Back to plan'}).click();
  await viewer.getByRole('button',{name:'Return to live'}).click();
  await viewer.locator('.status').filter({hasText:'routine'}).waitFor();
  console.log('PASS saved incident replay and return to live');
  await examiner.getByRole('button',{name:'Theft watch'}).click();
  await examiner.getByRole('button',{name:'Enable camera'}).waitFor();
  if (await examiner.locator('video').evaluate((el:HTMLVideoElement)=>!!el.srcObject))
    throw new Error('Camera must be off at launch');
  await examiner.getByRole('button',{name:'Security home'}).click();
  await examiner.getByRole('button',{name:'Open simulation'}).click();
  await examiner.getByRole('button',{name:'Other drills'}).click();
  await examiner.getByRole('button',{name:'Start demo',exact:true}).waitFor();
  await writeFile(stateFile,await runId.innerText());
  console.log('PASS paired, measured smoke incident, reset, 3D, camera off and trial return');
}

async function show(host:Host) {
  const vision=localVision();
  const recorded=recordingVision();
  host.radio.home.setReview(recorded.inspect);
  const decoder=resolve('decoder/ffmpeg.exe');
  if(check){
    const frame=execFileSync(decoder,['-v','error','-f','lavfi','-i','color=size=32x32','-frames:v','1',
      '-f','image2pipe','-vcodec','bmp','pipe:1'],{windowsHide:true,timeout:15000});
    if(frame.toString('ascii',0,2)!=='BM'||frame.length!==frame.readUInt32LE(2))throw Error('Decoder check failed');
    console.log('PASS bundled decoder');
  }
  const photos=incidentPhotos(data,host.radio);
  const network=networkCamera(host.radio,vision,()=>console.log('TONE'),false,undefined,decoder,photos);
  const managed=check?undefined:managedPhone(host.radio.home);
  let mobile:Awaited<ReturnType<typeof startHomeListener>>;
  if(managed)void managed.restore().catch(()=>console.log('STATUS Waiting for the configured phone HTTPS connection'));
  const preference=join(data,'phone-link.json');
  const local=!managed?lanPhone(host.radio.home,data,check?0:undefined):undefined;
  await local?.restore();
  if(!check&&!managed){
    let configuring=false;
    const enable=async()=>{
      if(mobile||configuring||local?.origin||local?.status().unavailable)return;
      configuring=true;
      try{
        const link=await startPrivatePhone(host.radio.home);
        try{await writeFile(preference,JSON.stringify({enabled:true}));}catch(e){await link.close();throw e;}
        mobile=link;
      }finally{configuring=false;}
    };
    host.radio.home.setAutoSetup(enable,async()=>{
      await writeFile(preference,JSON.stringify({enabled:false}));
      await mobile?.close();
      mobile=undefined;
    });
    if(await readFile(preference,'utf8').then(s=>JSON.parse(s).enabled===true).catch(()=>false))
      await enable().catch(()=>console.log('STATUS Reconnect private phone network'));
  }
  // Windows may start Relay Home before DHCP is ready. Retry only the saved adapter.
  const retry=setInterval(()=>{
    if(managed)void managed.restore().catch(()=>undefined);
    if(local?.needsRestore)void host.radio.home.retryLan(local.restore).catch(()=>undefined);
  },30000);
  try{await runWindows(host,vision,photos,network,()=>!!managed||!!mobile||!!local?.origin||!!local?.needsRestore);}
  finally{clearInterval(retry);network.close();vision.close();recorded.close();await local?.close();await mobile?.close();await managed?.close();}
}

async function runWindows(host:Host,vision:ReturnType<typeof localVision>,photos:ReturnType<typeof incidentPhotos>,
  network:ReturnType<typeof networkCamera>,serving:()=>boolean){
  let browser:Browser|undefined,viewer:Page|undefined,examiner:Page|undefined;
  let camera:ReturnType<typeof background>|undefined;
  const internet=await internetAlerts(data,host.radio.delivery);
  let loudUntil=0,stoppedAt=0;
  let wifi:Awaited<ReturnType<typeof wireless>>|undefined;
  if(!check)host.radio.home.setAlarm(mode=>{
    if(mode==='loud'){console.log('SOS_ON');loudUntil=Date.now()+20000;}
    if(mode==='stop'){console.log('SOS_OFF');loudUntil=0;stoppedAt=Date.now();}
    return wifi?.emergency(mode!=='stop').delivery??'Hub only · No Android receiver linked';
  });
  let opening=false,backgroundMode=automatic;
  let pairedAt=0;
  let networkJob=Promise.resolve();
  const addressFile=join(data,'wifi-address.txt');
  let pairInfo:{ip:string;code:string;fingerprint:string;until:number}|undefined;
  const closed=()=>{
    if(opening||(viewer&&!viewer.isClosed())||(examiner&&!examiner.isClosed()))return;
    const state=host.radio.read();
    if(serving()||backgroundMode||wifi||state.background||state.source==='phone'&&state.id){
      console.log('TRAY');
    }else finish();
  };
  async function resident(){
    if(!browser)throw Error('Open Relay Home again');
    if(!viewer||viewer.isClosed()){
      console.log('STATUS Opening resident dashboard');
      viewer=await pairWindow(browser,host,'viewer',check);
      viewer.on('close',closed);
    }
    return viewer;
  }
  async function desktop(page:Page){
    await page.exposeBinding('relaySafety',async({frame},request)=>{
      if(frame!==page.mainFrame()||new URL(frame.url()).origin!==host.url||
         new URL(frame.url()).pathname!=='/examiner'||
         !host.examiner(await frame.evaluate(()=>sessionStorage.getItem('relay-session-examiner'))))
        throw Error('Private window only');
      const {action,id,kind,profile,pictures,raw}=request;
      if(action==='internet'){
        if(!await frame.evaluate(()=>document.visibilityState==='visible'))throw Error('Open the private window');
        return internet.settings(request.command);
      }
      if(action==='capture'){
        const s=host.radio.read();
        if(!id||s.id!==id||s.background||s.source!=='laptop'||!profiles.includes(profile)||
          !captureChoices.includes(pictures)||typeof raw!=='string'||!s.events.some(e=>e.id===id&&e.kind===kind))
          throw Error('Camera event unavailable');
        photos.save(id,kind,profile,pictures,raw);
        return {};
      }
      if(['list','view','remove'].includes(action))return photos.access(action,id);
      if(!['status','loud','silent','stop'].includes(action))throw Error('Unknown action');
      if(action==='loud'){console.log('SOS_ON');loudUntil=Date.now()+20000;}
      if(action==='stop'){console.log('SOS_OFF');loudUntil=0;stoppedAt=Date.now();}
      const emergency=wifi?.emergency(action==='loud'||action==='silent');
      const received=emergency?.received??0;
      return {delivery:emergency?.delivery??'No laptop link to phone',received,photoStatus:photos.status(),
        ringing:Date.now()<loudUntil||received>stoppedAt&&Date.now()-received<20000};
    });
    await page.exposeBinding('relayVision',async({frame},request:VisionRequest)=>{
      if(frame!==page.mainFrame()||new URL(frame.url()).origin!==host.url||
         new URL(frame.url()).pathname!=='/examiner'||
         !host.examiner(await frame.evaluate(()=>sessionStorage.getItem('relay-session-examiner'))))
        throw Error('Private window only');
      const state=host.radio.read();
      if(request?.action==='status'&&state.id&&state.id===request.session&&state.background&&state.source==='laptop'){
        return await frame.evaluate(()=>document.visibilityState==='visible')?camera?.status(state.id)??{}:{};
      }
      if(!request||typeof request.session!=='string'||request.session.length>90||
        !['sample','add','remove','list','clear'].includes(request.action)||
        (request.name!==undefined&&(typeof request.name!=='string'||request.name.length>24)))
        throw Error('Invalid action');
      if(state.id?(request.action!=='sample'||state.source!=='laptop'||state.background||state.id!==request.session):
        !request.session.startsWith('preview-'))throw Error('Camera session changed');
      if(request.action==='sample'&&(!['people','family'].includes(request.mode??'')||
        typeof request.raw!=='string'||request.raw.length>930000))throw Error('Invalid sample');
      const interactive=await frame.evaluate(()=>document.visibilityState==='visible');
      if(request.action==='add'&&!interactive)throw Error('Return to the camera preview');
      return vision.inspect({...request,interactive});
    });
    await page.exposeBinding('relayHome',async({frame},action:unknown)=>{
      if(frame!==page.mainFrame()||new URL(frame.url()).origin!==host.url||new URL(frame.url()).pathname!=='/examiner')
        throw Error('Private window only');
      if(!host.examiner(await frame.evaluate(()=>sessionStorage.getItem('relay-session-examiner'))))
        throw Error('Open the private window again');
      if(action==='simulation'){
        await resident();
        await page.bringToFront();
      }else if(action==='cancel'){
        const task=networkJob.then(()=>{
          if(pairInfo)wifi?.cancelPairing();
          pairInfo=undefined;
        });
        networkJob=task.catch(()=>undefined);
        await task;
      }else if(action==='pair'||action==='pairPrivate'||action==='forget'){
        if(host.radio.read().source==='phone'&&host.radio.read().id)throw Error('Disarm the phone before changing the connection');
        retryNetwork=false;
        const task=networkJob.then(()=>configure(action));
        networkJob=task.catch(()=>undefined);
        await task;
      }else if(action==='test'||action==='night'||action==='stop'){
        if(!wifi)throw Error('Phone not connected');
        if(action==='test')wifi.testAlert();else await wifi.night(action==='night');
      }else if(action!=='status')throw Error('Unknown action');
      const health=wifi?.health();
      if(pairInfo&&!wifi?.pairing())pairInfo=undefined;
      return {enabled:!!wifi,health,pair:pairInfo,reconnecting:retryNetwork,phonePreview:network.phonePreview()};
    });
  }
  async function views(){
    if(opening)return;
    opening=true;
    try{
      if(!browser?.isConnected()){
        browser=await openBrowser();
        browser.on('disconnected',closed);
      }
      camera??=background(host.radio,host.url,channelUsed,undefined,vision,photos);
      if(pairedAt&&Date.now()-pairedAt>=4*60*60*1000){
        await viewer?.close().catch(()=>undefined);
        await examiner?.close().catch(()=>undefined);
        pairedAt=0;
      }
      if(!pairedAt)pairedAt=Date.now();
      if(!examiner||examiner.isClosed()){
        console.log('STATUS Opening security home');
        examiner=await pairWindow(browser,host,'examiner',check,desktop);
        examiner.on('close',closed);
        // Bind the native tray option before the watch component is mounted.
        await camera.attach(examiner);
      }
      await examiner.bringToFront();
      if(check){
        if(viewer&&!viewer.isClosed())throw Error('Unexpected second window at launch');
        await examiner.getByRole('heading',{name:'Camera off'}).waitFor();
        for(const theme of ['light','dark']){
          if(theme==='dark')await examiner.getByRole('button',{name:'Use dark theme'}).click();
          for(const width of [1366,390]){
            await examiner.setViewportSize({width,height:width===390?844:768});
            await examiner.waitForTimeout(250);
            if(!await examiner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
              throw Error('Security home exceeds viewport');
            await examiner.screenshot({path:join(data,'home-'+theme+'-'+width+'.png'),fullPage:true});
          }
        }
        await examiner.getByRole('button',{name:'Use light theme'}).click();
        await examiner.getByRole('button',{name:'Test recorded CCTV'}).click();
        await examiner.getByRole('button',{name:'Choose CCTV video'}).waitFor();
        await examiner.getByRole('button',{name:'Back to security home'}).click();
        console.log('PASS recorded CCTV intake');
        await examiner.getByRole('button',{name:'Home app & browser access'}).click();
        await examiner.getByRole('button',{name:'Enable home Wi-Fi'}).click();
        await examiner.getByRole('button',{name:'Show QR code'}).waitFor({timeout:35000});
        await checkPhone(host,examiner,data);
        await examiner.getByText('Manage Wi-Fi access').click();
        await examiner.getByRole('button',{name:'Turn off Wi-Fi access'}).click();
        await examiner.getByRole('button',{name:'Confirm turn off'}).click();
        await examiner.getByRole('button',{name:'Enable home Wi-Fi'}).waitFor();
        console.log('PASS local HTTPS setup and turn off');
        await examiner.getByRole('button',{name:'Show browser code'}).click();
        const home=await browser.newPage({viewport:{width:390,height:844}});
        try{
          await home.goto(host.url+'/home/');
          await home.getByLabel('Six-digit browser code').fill(await examiner.locator('.home-access b').innerText());
          await home.getByRole('button',{name:'Connect to hub'}).click();
          await home.getByRole('heading',{name:'Disarmed',exact:true}).waitFor({timeout:12000});
          await home.getByRole('button',{name:'Lab',exact:true}).click();
          await home.getByText('575.0',{exact:true}).waitFor();
          await examiner.getByRole('button',{name:'Close browser access'}).click();
          await examiner.getByRole('button',{name:'Home app & browser access'}).click();
          await examiner.getByRole('button',{name:'Revoke browser access'}).click();
          await examiner.getByRole('button',{name:'Confirm revoke all browsers'}).click();
          await home.getByRole('heading',{name:'Connect your home'}).waitFor({timeout:12000});
          await examiner.getByRole('button',{name:'Close browser access'}).click();
          console.log('PASS homeowner PWA, sampled lab and revocation');
        }finally{await home.close();}
        await examiner.setViewportSize({width:1366,height:768});
        await examiner.getByRole('button',{name:'Pair Android',exact:true}).click();
        await examiner.getByRole('button',{name:'Cancel',exact:true}).click();
        if(wifi)throw Error('Pairing must require confirmation');
        await examiner.getByRole('button',{name:'Pair Android',exact:true}).click();
        await examiner.getByRole('button',{name:'Show pairing code'}).click();
        await examiner.locator('.pair-values').waitFor();
        await examiner.getByRole('button',{name:'Stop pairing'}).click();
        await examiner.getByRole('button',{name:'Disconnect',exact:true}).click();
        await examiner.getByRole('button',{name:'Pair Android',exact:true}).waitFor();
        if(wifi)throw Error('Listener must close after disabling');
        await examiner.getByRole('button',{name:'Set up camera'}).click();
        await examiner.getByRole('button',{name:'Enable camera'}).waitFor();
        await examiner.getByRole('button',{name:'Security home'}).click();
        await examiner.getByRole('button',{name:'Open simulation'}).click();
        await examiner.getByRole('button',{name:'Other drills'}).click();
        await examiner.getByText('Web dashboard',{exact:true}).waitFor();
        console.log('PASS security home, single window, pairing consent, camera off, simulation launches resident');
        await verify(host,await resident(),examiner);
      }
    }finally{opening=false;}
  }
  async function configure(command:string){
    if(command==='forget'){
      pairInfo=undefined;
      await writeFile(addressFile,'');
      await wifi?.close(true);wifi=undefined;
      await writeFile(join(data,'paired-receiver.json'),'null');
      console.log('WIFI_OFF');
      return;
    }
    const saved=(await readFile(addressFile,'utf8').catch(()=>'')).trim();
    if(command==='restore'&&!saved)return;
    const choices=interfaces();
    const ip=check?'127.0.0.1':command==='restore'?saved:command==='pairPrivate'?privateAdapter():choices[0]?.address;
    if(!ip||(!check&&!choices.some(c=>c.address===ip)&&privateAdapter()!==ip))throw Error('Address unavailable');
    if(!wifi||ip!==saved){
      if(wifi?.health().night?.state==='running')throw Error('Finish the overnight check before switching connections');
      const previous=wifi;
      const next=await wireless(data,ip,host.radio,check?0:4318);
      try{await writeFile(addressFile,ip);}
      catch(e){await next.close();throw e;}
      wifi=next;
      pairInfo=undefined;
      await previous?.close();
    }
    if(command==='pair'||command==='pairPrivate'){
      pairInfo={...wifi.issue(),until:Date.now()+300000};
    }else if(command==='wifi'){
      pairInfo=undefined;
      const info=wifi.issue();
      console.log('WIFI '+info.ip+' '+info.code+' '+info.fingerprint);
    }
  }
  let retryNetwork=false;
  if(check&&!automatic){try{await views();}finally{await browser?.close();}return;}
  if(!automatic){
    try{await views();}
    catch(e){await browser?.close();throw e;}
  }
  if(!check)await configure('restore').catch(()=>{retryNetwork=true;console.log('WIFI_ERROR');});
  const retry=setInterval(()=>{
    if(!retryNetwork)return;
    networkJob=networkJob.then(async()=>{
      if(!retryNetwork)return;
      await configure('restore');
      retryNetwork=false;
    }).catch(()=>undefined);
  },30000);
  let last='',nightActive=false;
  const poll=setInterval(()=>{
    const checking=wifi?.health().night?.state==='running';
    if(checking!==nightActive){nightActive=checking;console.log(checking?'NIGHT_ON':'NIGHT_OFF');}
    const state=host.radio.read();
    if(!check)internet.observe(state);
    const status=!state.id?'off':state.feedLost?'lost':state.alarm??(state.background?'background':state.source??'laptop');
    if(status!==last){console.log('GUARD '+status);last=status;}
  },500);
  let connecting:Promise<void>|undefined;
  let release:(()=>Promise<void>)|undefined;
  input.on('line',command => {
    const supply=command.split(' ')[1];
    if(command.startsWith('supply ')&&(supply==='ac'||supply==='battery'||supply==='unknown'))
      void host.radio.home.samplePower(supply).catch(()=>undefined);
    if(command==='usb'&&!connecting){
      connecting=(async()=>{
        if(release)await release().catch(()=>undefined);
        release=await connectUsb(data,Number(new URL(host.url).port));
        console.log('PAIR '+host.url+' '+host.code('viewer'));
      })().catch(()=>{console.log('USB_ERROR');}).finally(()=>{connecting=undefined;});
    }
    if (command==='viewer') console.log('PAIR '+host.url.replace('127.0.0.1','10.0.2.2')+' '+host.code('viewer'));
    if(command==='wifi'||command==='forget'){
      retryNetwork=false;
      networkJob=networkJob.then(()=>configure(command)).catch(()=>{console.log('WIFI_ERROR');});
    }
    if(command==='show'){
      backgroundMode=false;
      void views().catch(()=>console.log('VIEW_ERROR'));
    }
  });
  console.log('READY');
  if(check&&automatic){
    if(browser||camera||host.radio.read().id)throw Error('Unexpected camera or windows at startup');
    const result=await fetch(host.url+'/health');
    if(!result.ok)throw Error('Startup service not ready');
    const listener=await wireless(data,'127.0.0.1',host.radio,0);
    try{
      if(listener.issue().fingerprint.length!==24)throw Error('Wi-Fi identity unavailable');
    }finally{await listener.close(true);}
    console.log('PASS automatic startup, local service, Wi-Fi identity, camera and windows off');
    finish();
  }
  closed();
  await stopped;
  clearInterval(retry);
  clearInterval(poll);
  internet.close();
  await networkJob;
  await wifi?.close();
  await camera?.close();
  await photos.flush();
  await browser?.close();
  await connecting;
  if(release)await release().catch(()=>undefined);
}

async function run() {
  console.log('STATUS Starting local database');
  const db = await database();
  try {
    const host = await localSession(db.uri,await freePort(4317));
    try {
      console.log('STATUS Preparing security home');
        await Promise.race([show(host),db.exited.then(()=>{
          // Unwind camera, listener and browser ownership even when the
          // database is already gone. Bound stalled cleanup before restart.
          finish();
          setTimeout(()=>process.exit(1),12000).unref();
          throw new Error('The private database stopped. Monitoring was interrupted.');
        })]);
    } finally { await host.close(); }
  } finally { await db.close(); }
}
run().catch(error=>{
  console.error(error instanceof Error?error.message:'Could not start the local demo.');
  process.exitCode=1;
}).finally(()=>{input.close();process.stdin.unref?.();});
