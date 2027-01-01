import {spawn,type ChildProcess} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {phoneBitmap,phoneCommand,capturePhone,type CameraSettings} from './phone-camera';
import {detector,measureFrame,presenceOnly,type WatchReading} from '../../packages/core/src/watch';
import {shouldCapture} from '../../packages/core/src/protection';
import type {incidentPhotos} from './photos';
import {matchesAnalysis,preferIncoming,previewSignal,previewFrame,type Bitmap} from './preview-frame';
import {secondView} from '../../packages/core/src/second-view';
import {personTracks} from '../../packages/core/src/person-tracks';
import {recorder} from './recorder';
import {localIP} from './wireless';
import {feet,trackingFeet,cameraGateTracker,validGate,personLimit,type Gate,type Foot,type Crossing} from '../../packages/core/src/gate';
import type {createService} from '../../apps/server/src/service';
import type {localVision} from './vision';

type Radio=Awaited<ReturnType<typeof createService>>['radio'];
const point=z.strictObject({x:z.number().min(0).max(1),y:z.number().min(0).max(1)});
const gate=z.strictObject({a:point,b:point,area:z.array(point).length(4)}).refine(validGate);
const command=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('connect'),address:z.string().max(1024),channel:z.int().min(1).max(256)}),
  z.strictObject({action:z.literal('arm'),gate,pin:z.string().regex(/^\d{6}$/),sound:z.boolean()}),
  z.strictObject({action:z.literal('read'),after:z.int().nonnegative().optional(),observer:z.boolean().optional()}),
  z.strictObject({action:z.literal('stop')}),
  z.strictObject({action:z.literal('options')}),
  z.strictObject({action:z.literal('find'),network:z.string().max(64)}),
  z.strictObject({action:z.literal('login'),unit:z.int().nonnegative(),user:z.string().min(1).max(128),password:z.string().min(1).max(256)}),
  z.strictObject({action:z.literal('select'),index:z.int().nonnegative()}),
  z.strictObject({action:z.literal('save')}),
  z.strictObject({action:z.literal('recall')}),
  z.strictObject({action:z.literal('forget')}),
]);
function deny(message:string):never{throw Object.assign(Error(message),{status:400});}
export function channelAddress(address:string,channel:number,fixture=false){
  const invalid='Use a private IPv4 RTSP channel address. Encode special characters in credentials.';
  if(/[^!-~]|['\\#]/.test(address)||!address.startsWith('rtsp://'))deny(invalid);
  let url:URL;
  try{url=new URL(address.replaceAll('{channel}',String(channel)));}catch{deny(invalid);}
  if(url.protocol!=='rtsp:'||!(localIP(url.hostname)||fixture&&url.hostname==='127.0.0.1')
    ||url.port==='0'||url.href.includes("'"))deny(invalid);
  return url.href;
}

// One bounded, uncompressed BMP per decoded image. The UI receives that same
// bitmap. Supply the top-left padded 416 RGBA expected by the existing worker.
function pixels(bmp:Buffer){
  const offset=bmp.readUInt32LE(10),w=bmp.readInt32LE(18),h=bmp.readInt32LE(22);
  const stride=(3*w+3)&~3;
  if(w<2||h<2||w>416||h>416||bmp.readUInt16LE(28)!==24||offset+h*stride>bmp.length)throw Error('Bitmap');
  const rgba=Buffer.alloc(416*416*4,114);
  let total=0,squares=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=offset+(h-1-y)*stride+x*3,j=(y*416+x)*4;
    rgba[j]=bmp[i+2];rgba[j+1]=bmp[i+1];rgba[j+2]=bmp[i];rgba[j+3]=255;
    const v=(bmp[i]+6*bmp[i+1]+3*bmp[i+2])/10;
    total+=v;squares+=v*v;
  }
  const mean=total/(w*h);
  return {w,h,raw:rgba,dark:mean<12||mean>246||squares/(w*h)-mean*mean<13};
}

export function networkCamera(radio:Radio,engine:Pick<ReturnType<typeof localVision>,'inspect'>,tone:()=>void,fixture=false,probePort?:number,decoder='ffmpeg',photos?:ReturnType<typeof incidentPhotos>){
  const setup=recorder(globalThis.process.env.RELAY_HOME_DATA??'.relay-data',probePort);
  let process:ChildProcess|undefined,address='',generation=0,seq=0;
  let image:Buffer|undefined,frameAt=0,requested=0,attempt=0,retryAt=0,started=0;
  let owner='',preview='',armedGate:Gate|undefined,tracker:ReturnType<typeof cameraGateTracker>|undefined;
  let busy=false,pending=false,sound=false,problem='',darkSince=0,lastPulse=0,analyzed=0,checkedAt=0;
  const display=personTracks(),secondary=secondView();
  let tentative:Foot[]=[];
  let completed:Bitmap|undefined,sourceEpoch=0;
  const signal=previewSignal();
  function clearDisplay(){signal.release();sourceEpoch++;display.clear();secondary.clear();tentative=[];completed=undefined;}
  let points:Foot[]=[],failed=false,limitedUntil=0;
  let phone:{device:string;stream:string;serial:number;size?:string;gray?:Uint8Array;detail?:string;
    settings?:Omit<CameraSettings,'pin'|'stream'|'action'|'gate'>;sensor?:ReturnType<typeof detector>}|undefined;
  let queue:{signal:WatchReading;crossing?:Crossing;percent?:number;observedAt?:number;photo?:Buffer}[]=[];
  function enqueue(signal:WatchReading,observedAt:number,percent=0){
    if(seen.has(signal)||tracker&&presenceOnly(signal))return;
    seen.add(signal);
    const photo=phone?.settings&&shouldCapture(phone.settings.pictures,signal)?image:undefined;
    queue.push({signal,observedAt,percent,photo});
  }
  const seen=new Set<string>();
  function reset(){
    clearDisplay();phone=undefined;liveSince=0;setup.clear();generation++;address='';process?.kill();process=undefined;
    owner='';image=undefined;tracker=undefined;armedGate=undefined;points=[];problem='';
    frameAt=attempt=retryAt=darkSince=lastPulse=analyzed=checkedAt=limitedUntil=0;
    queue=[];seen.clear();failed=false;
  }
  function decode(){
    const proc=spawn(decoder,['-hide_banner','-loglevel','error','-protocol_whitelist','tcp,pipe,rtsp,rtp',
      '-f','concat','-safe','0','-threads','2','-filter_threads','1','-i','pipe:0','-map','0:v:0','-an','-vf',
      'fps=6,scale=416:416:force_original_aspect_ratio=decrease','-c:v','bmp','-pix_fmt','bgr24',
      '-f','image2pipe','pipe:1'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    started=Date.now();process=proc;
    proc.stdin.on('error',()=>{});
    proc.stdin.end("ffconcat version 1.0\nfile '"+address+"'\noption rtsp_transport tcp\noption timeout 5000000\n");
    let buf:Buffer=Buffer.alloc(0);
    proc.stdout.on('data',(chunk:Buffer)=>{
      if(process!==proc)return;
      buf=Buffer.concat([buf,chunk]);
      while(buf.length>=6){
        const size=buf.readUInt32LE(2);
        if(buf[0]!==66||buf[1]!==77||size<54||size>530000){proc.kill();return;}
        if(buf.length<size)break;
        image=buf.subarray(0,size);buf=buf.subarray(size);
        seq++;frameAt=Date.now();attempt=0;problem='';
      }
      submitNetwork();
    });
    proc.on('error',()=>{if(process===proc)problem='Video tools missing. Reopen the original Windows app to repair it.';});
    proc.on('close',()=>{
      if(process!==proc)return;
      clearDisplay();process=undefined;image=undefined;points=[];checkedAt=0;
      problem||='Stream unavailable. Check the channel and camera login. Retrying…';
      retryAt=Date.now()+Math.min(12000,1000*2**attempt++);
    });
  }
  async function inspect(bmp:Buffer,serial:number,at:number){
    const token=sourceEpoch,session=owner||preview;
    busy=true;
    try{
      const {w,h,raw,dark}=pixels(bmp);
      const settings=phone?.settings;
      const reply=await engine.inspect({action:'sample',mode:settings?.family?'family':'people',session,raw,
        profile:settings?.profile,fallWatch:settings?.fallWatch,directional:!owner||!!tracker});
      if(sourceEpoch!==token||session!==(owner||preview)||!image||Date.now()-at>1200)return;
      if(!reply.bodies)throw Error('No analysis');
      const wide=reply.directionalBodies!==undefined;
      points=feet(reply.directionalBodies??reply.bodies,w,h,true);
      // Advisory only. Alarms consume the untouched bodies/support below.
      const key=[session,wide?'wide':'nano',reply.personBackend,w,h,phone?.stream].join('/');
      const tracked=display.update(reply.directionalBodies??reply.bodies,
        (wide?reply.directionalSupport:reply.support)??[],at,key);
      // M and Nano already ran. Show only corroborated current-frame
      // evidence. Never feed the extra observations into alarm logic.
      const extra=wide?secondary.update(reply.bodies,reply.directionalSupport??[],tracked,at,key):[];
      if(!wide)secondary.clear();
      tentative=feet([...tracked.filter(p=>p.tentative),...extra],w,h);
      completed={seq:serial,at,image:bmp};
      analyzed=serial;checkedAt=Date.now();signal.release();
      // Let a homeowner read the warning through momentary count fluctuations.
      if(points.length>=personLimit)limitedUntil=checkedAt+3000;
      if(phone)phone.detail=reply.detail;
      if(!owner)return;
      if(phone){
        if(reply.degraded)enqueue('visionLost',at);
        if(reply.signal)enqueue(reply.signal,at);
        for(const signal of reply.extra??[])enqueue(signal,at);
      }
      if(!tracker)return;
      if(!dark)darkSince=0;
      else if(!darkSince)darkSince=at;
      else if(at-darkSince>=1500&&!seen.has('obscured')){
        queue.push({signal:'obscured'});seen.add('obscured');
      }
      const paths=wide?points:trackingFeet(points,reply.support,w,h);
      for(const crossing of tracker(paths,at,wide?'wide':'nano'))queue.push({signal:'intrusion',crossing});
    }catch{if(sourceEpoch===token){checkedAt=0;clearDisplay();}}
    finally{
      busy=false;
      // At most one inference in flight. Skip superseded frames when
      // the worker takes longer than the 6 Hz decoder interval.
      if(address&&submitted!==seq)setImmediate(submitNetwork);
    }
  }
  function submitNetwork(){
    if(!address||!image||busy||submitted===seq||Date.now()-frameAt>=1200)return;
    if(owner&&radio.read().id!==owner)return;
    submitted=seq;
    void inspect(image,seq,frameAt);
  }
  async function pulse(now:number,live:boolean){
    const token=generation;
    pending=true;
    try{
      const event=live?queue[0]:undefined;
      const before=radio.read();
      const next=await radio.desktop({action:'pulse',id:owner,percent:event?.percent??0,fresh:live,observedAt:event?.observedAt,
        signal:live?event?.signal??null:'lost',crossing:event?.crossing});
      if(token!==generation)return;
      lastPulse=now;failed=false;
      if(event)queue.shift();
      if(event?.photo&&photos&&phone?.settings&&next.events.some(e=>e.id===owner&&e.kind===event.signal))
        capturePhone(decoder,photos,event.photo,owner,event.signal,phone.settings.profile);
      if(sound&&(event&&event.signal!=='familySeen'&&next.alarm===event.signal||!before.feedLost&&next.feedLost))tone();
    }finally{pending=false;}
  }
  let submitted=0,liveSince=0;
  function tick(){
    if(!address&&!phone)return;
    const now=Date.now(),active=radio.read().id;
    if(!arming&&(owner?owner!==active:!!active||now-requested>30000)){reset();return;}
    if(address&&!process&&now>=retryAt)decode();
    if(process&&now-Math.max(started,frameAt)>9000)process.kill();
    const live=!!image&&now-frameAt<3000;
    if(!live)liveSince=0;
    else liveSince||=now;
    if(phone&&live&&image&&!busy&&submitted!==seq){
      submitted=seq;void inspect(image,seq,frameAt);
    }
    if(!owner)return;
    if(!live){
      clearDisplay();tracker?.interrupt();
      points=[];darkSince=0;
      if(phone){image=undefined;phone.detail=undefined;}
    }
    if(live&&now-Math.max(checkedAt,liveSince)>3500&&!seen.has('visionLost')){
      queue.push({signal:'visionLost'});seen.add('visionLost');
    }
    if(!pending&&(now-lastPulse>=900||live&&queue.length||!live&&!radio.read().feedLost))
      void pulse(now,live).catch(()=>{failed=true;});
  }
  let arming=false;
  async function handle(body:unknown){
    const parsed=command.safeParse(body);
    if(!parsed.success)deny('Check the channel, line, area and six-digit PIN.');
    const c=parsed.data,now=Date.now();
    if(arming)deny('Wait for arming to finish.');
    if(owner&&radio.read().id!==owner)reset();
    if(c.action==='read'){
      if(!c.observer&&!phone)requested=now;
      // Prefer a pending, newer result if the previous overlay is close
      // to expiry. A slow viewer never delays capture or the watch.
      let readAt=now;
      const epoch=sourceEpoch;
      if((address||phone)&&image&&busy&&preferIncoming({seq,at:frameAt,image},completed,now,c.after)){
        await signal.wait();
        readAt=Date.now();
      }
      const ready=epoch===sourceEpoch&&!!image&&readAt>=frameAt&&readAt-frameAt<1500;
      const frame=ready&&image?previewFrame({seq,at:frameAt,image},completed,readAt,c.after):undefined;
      const bitmap=frame&&c.after!==frame.seq?frame.image.toString('base64'):undefined;
      // Serialization also consumes time when the host is under load.
      const sentAt=Date.now();
      const healthy=matchesAnalysis(frame,completed,sentAt);
      return {connected:!!address||!!phone,ready,healthy,seq:frame?.seq??seq,decodedSeq:seq,waitMs:readAt-now,
        analyzed,frameAt:frame?.at??frameAt,gate:armedGate,fixture,
        phone:!!phone,detail:healthy?phone?.detail:undefined,zone:phone?.settings?.zone,
        tentative:healthy?tentative:[],points:healthy?points:[],limited:healthy&&sentAt<limitedUntil,issue:failed?'Watch service unavailable':problem,
        bitmap};
    }
    if(radio.read().id)deny('Disarm the active watch first.');
    if(phone)deny('Stop sharing on the phone before switching cameras.');
    if(c.action==='stop'){reset();return {};}
    if(c.action==='options')return setup.options();
    if(c.action==='find'){
      if(fixture&&!probePort)deny('Discovery is off for this test.');
      return setup.find(c.network).catch(()=>deny('Choose the network your camera uses and try again.'));
    }
    if(c.action==='login')return setup.login(c.unit,c.user,c.password).catch(()=>deny('Check the camera account, ONVIF setting and recorder clock. Try a view-only ONVIF account.'));
    if(c.action==='save'){
      if(!address||!image||now-checkedAt>1500)deny('Wait for a clear preview first.');
      await setup.save(address).catch(()=>deny('Windows could not protect this connection. Try again.'));
      return {};
    }
    if(c.action==='forget'){await setup.forget().catch(()=>deny('Saved connection is unavailable.'));return {};}
    if(c.action==='select'||c.action==='recall'){
      const before=generation;
      const source=await (c.action==='select'?setup.select(c.index):setup.recall())
        .catch(()=>deny('Could not open this channel. Find the recorder again or try another channel.'));
      const url=channelAddress(source,1,fixture);
      if(before!==generation||arming||radio.read().id)deny('Camera status changed. Check the current watch.');
      reset();address=url;requested=Date.now();preview='preview-network-'+randomUUID();decode();return {};
    }
    if(c.action==='connect'){
      const url=channelAddress(c.address,c.channel,fixture);
      reset();address=url;requested=now;preview='preview-network-'+randomUUID();decode();return {};
    }
    if(!image||now-frameAt>1200||now-checkedAt>1500||pixels(image).dark)deny('Wait for fresh analysis and a clear, well-lit view.');
    arming=true;
    try{
      const result=await radio.desktop({action:'arm',pin:c.pin,mode:'motion',directional:true,input:'rtsp'});
      owner=result.id!;armedGate=c.gate;tracker=cameraGateTracker(c.gate);sound=c.sound;
      return {id:owner};
    }finally{arming=false;}
  }
  radio.home.setPhone({
    owns:device=>phone?.device===device,
    async command(device,body){
      const parsed=phoneCommand.safeParse(body);
      if(!parsed.success)deny('Check the phone camera settings.');
      const c=parsed.data,now=Date.now();
      if(arming)deny('Wait for camera setup to finish.');
      if(owner&&radio.read().id!==owner)reset();
      if(c.action==='phoneStart'){
        if(address||radio.read().id&&!owner||phone&&(phone.device!==device||phone.stream&&now-requested<3000))
          deny('Another camera is in use. Stop it before sharing.');
        if(!phone){reset();phone={device,stream:'',serial:0};preview='preview-wifi-'+randomUUID();}
        clearDisplay();phone.stream=randomUUID();phone.serial=0;requested=now;
        return {stream:phone.stream};
      }
      if(!phone||phone.device!==device||c.stream!==phone.stream)deny('Start sharing again from the camera phone.');
      if(c.action==='phoneStop'){
        if(!owner)reset();
        else {phone.stream='';image=undefined;checkedAt=0;frameAt=0;generation++;tick();}
        return {ok:true};
      }
      if(c.action==='phoneVisitor'){
        if(!owner||c.id!==owner)deny('Watch changed.');
        await radio.desktop({action:'visitor',id:owner,pin:c.pin});
        return {ok:true};
      }
      const line=gate.safeParse(c.gate);
      if(owner||radio.read().id||!phone.gray||!image||now-frameAt>1200||now-checkedAt>1500||
         measureFrame(phone.gray,phone.gray,c.zone).obscured)deny('Wait for a clear, well-lit preview and fresh analysis.');
      if(c.directional&&(c.mode!=='motion'||!line.success))deny('Check your entrance line.');
      const sensor=detector(phone.gray,c.zone,c.mode,c.profile);
      arming=true;
      try{
        const next=await radio.desktop({action:'arm',mode:c.mode,directional:c.directional,input:'wifi',pin:c.pin});
        owner=next.id!;sound=c.sound;phone.sensor=sensor;
        phone.settings={mode:c.mode,profile:c.profile,zone:c.zone,family:c.family,pictures:c.pictures,
          fallWatch:c.fallWatch,directional:c.directional,sound};
        if(c.directional&&line.success){armedGate=line.data;tracker=cameraGateTracker(line.data);}
        return {id:owner};
      }finally{arming=false;}
    },
    frame(device,stream,serial,w,h,rgba){
      if(!phone||!stream||phone.device!==device||phone.stream!==stream||owner&&owner!==radio.read().id||
        !owner&&!arming&&radio.read().id)deny('Camera session ended.');
      if(!Number.isSafeInteger(serial)||serial<=phone.serial)deny('Stale frame');
      const size=w+'x'+h;
      if(owner&&phone.size!==size)deny('Return the phone to its original orientation or disarm.');
      const now=Date.now();
      if(now-frameAt<90){phone.serial=serial;return;}
      const frame=phoneBitmap(w,h,rgba);
      if(!frame)deny('Invalid camera frame');
      if(phone.size&&phone.size!==size){clearDisplay();checkedAt=0;}
      phone.size=size;phone.gray=frame.gray;phone.serial=serial;
      image=frame.bmp;seq++;frameAt=requested=now;
      if(phone.sensor&&owner){
        const result=phone.sensor(frame.gray,now);
        if(result.signal)enqueue(result.signal,now,result.percent);
      }
    },
  });
  const timer=setInterval(tick,100);
  radio.registerCamera(handle);
  return {phonePreview:()=>phone&&!owner?{bitmap:image&&Date.now()-frameAt<1500?image.toString('base64'):undefined}:undefined,
    close:()=>{clearInterval(timer);radio.home.setPhone();radio.registerCamera(undefined);reset();}};
}
