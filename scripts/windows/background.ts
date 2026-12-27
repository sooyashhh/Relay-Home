import { chromium, type Browser, type Page } from 'playwright-core';
import { z } from 'zod';
import {cameraSample,snapshot} from '../../packages/core/src/camera-sample';
import {fullFeed,tileName,tileSource} from '../../packages/core/src/recorder';
import {captureChoices,profiles,shouldCapture} from '../../packages/core/src/protection';
import type {incidentPhotos} from './photos';
import {localVision,noVision} from './vision';
import { detector, measureFrame, watchModes,presenceOnly } from '../../packages/core/src/watch';
import {cameraGateTracker,validGate,feet,trackingFeet} from '../../packages/core/src/gate';
import type { createService } from '../../apps/server/src/service';

type Radio=Awaited<ReturnType<typeof createService>>['radio'];
const unit=z.number().min(0).max(1);
const point=z.strictObject({x:unit,y:unit});
const config=z.strictObject({
  gate:z.strictObject({a:point,b:point,area:z.array(point).length(4)}).refine(validGate).optional(),
  pin:z.string().regex(/^\d{6}$/),mode:z.enum(watchModes),
  zone:z.strictObject({x:unit,y:unit,width:unit,height:unit}),
  sound:z.boolean(),
  profile:z.enum(profiles).default('Away'),pictures:z.enum(captureChoices).default('off'),
  fallWatch:z.boolean().default(false),
  tile:z.strictObject({side:z.int().min(1).max(4),index:z.int().min(0).max(15)})
    .refine(t=>t.index<t.side*t.side).default(fullFeed),
  vision:z.enum(['off','people','family']).default('off'),
});
export function background(radio:Radio,origin:string,channel:string,fixture?:string,engine=localVision(),photos?:ReturnType<typeof incidentPhotos>){
  let capture:Browser|undefined,interval:NodeJS.Timeout|undefined,busy=false;
  let current:{id:string;detail:string;at:number}|undefined;
  let requested=0,running='';
  function status(id:string){
    if(!capture||radio.read().id!==id)return {};
    requested=performance.now();
    const fresh=current?.id===id&&requested-current.at<=3000?current.detail:'';
    return running?{detail:fresh?running+' · '+fresh:running}:{};
  }
  async function close(){
    current=undefined;requested=0;running='';
    clearInterval(interval);
    const browser=capture;
    capture=undefined;
    await browser?.close().catch(()=>undefined);
  }
  async function attach(page:Page){
    await page.exposeBinding('relayContinuous',async({frame},payload)=>{
      const data=config.safeParse(payload);
      if(!data.success||busy||frame!==page.mainFrame()||new URL(frame.url()).origin!==origin||
        !new URL(frame.url()).pathname.startsWith('/examiner')||radio.read().id)return false;
      const {mode,pin,zone,sound,vision,profile,pictures,fallWatch,tile,gate}=data.data;
      if(gate&&(mode!=='motion'||vision==='off'))return false;
      if(zone.width<.15||zone.height<.15||zone.width+zone.x>1.001||zone.height+zone.y>1.001)return false;
      busy=true;
      try{
        const consent=await frame.evaluate(async()=>{
          const stream=document.querySelector('video')?.srcObject;
          if(!(stream instanceof MediaStream)||!stream.active||!stream.getVideoTracks().length)return '';
          const track=stream.getVideoTracks()[0];
          if(track.getSettings().displaySurface||!track.label||track.readyState!=='live'||track.muted)return '';
          const inputs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.label===track.label);
          if(inputs.length!==1||inputs[0].deviceId!==track.getSettings().deviceId)return '';
          const label=track.label;
          stream.getTracks().forEach(track=>track.stop());
          return label;
        });
        if(!consent)return false;
        await close();
        // Only after a user has enabled the visible preview and opted in.
        const browser=await chromium.launch({channel,headless:true,args:fixture?
          ['--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+fixture]:[]});
        capture=browser;
        const ctx=await browser.newContext();
        await ctx.grantPermissions(['camera'],{origin});
        const worker=await ctx.newPage();
        await worker.route('**/*',r=>r.request().url()===origin+'/capture'?
          r.fulfill({contentType:'text/html',body:'<video muted autoplay playsinline></video>'}):r.abort());
        await worker.goto(origin+'/capture');
        const read=await worker.evaluateHandle(async(label:string)=>{
          const v=document.querySelector('video')!;
          // Device IDs are scoped to a browser context. Require the same unique
          // camera name in this context, then open its exact local ID.
          const inputs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.label===label);
          if(inputs.length!==1||!inputs[0].deviceId)throw Error('No unique camera input');
          const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:inputs[0].deviceId},width:{ideal:1280},height:{ideal:720}}});
          if(s.getVideoTracks()[0]?.label!==label){s.getTracks().forEach(t=>t.stop());throw Error('Camera changed');}
          v.srcObject=s;
          await v.play();
          const c=document.createElement('canvas');
          c.width=96;c.height=54;
          const ctx=c.getContext('2d',{willReadFrequently:true})!;
          let prev=-1;
          return (image?:HTMLCanvasElement|HTMLVideoElement)=>{
            if(!s.active||s.getVideoTracks()[0].muted||v.readyState<2||v.currentTime===prev)return null;
            prev=v.currentTime;
            ctx.drawImage(image??v,0,0,96,54);
            const pixels=ctx.getImageData(0,0,96,54).data;
            const frame:number[]=[];
            for(let i=0;i<pixels.length;i+=4)frame.push(Math.floor((pixels[i]*3+pixels[i+1]*6+pixels[i+2])/10));
            return frame;
          };
        },consent);
        async function sample<T>(fn:(source:HTMLVideoElement|HTMLCanvasElement)=>T){
          const frame=await worker.evaluateHandle(tileSource,tile);
          try{return await frame.evaluate(fn);}finally{await frame.dispose();}
        }
        const measure=async()=>{
          if(tile.side===1)return read.evaluate(fn=>fn());
          const frame=await worker.evaluateHandle(tileSource,tile);
          try{return await read.evaluate((fn,image)=>fn(image),frame);}finally{await frame.dispose();}
        };
        await worker.waitForTimeout(1100);
        const first=await measure();
        if(!first||capture!==browser)throw Error('Camera unavailable');
        const base=new Uint8Array(first);
        if(measureFrame(base,base,zone).obscured)throw Error('No detail in view');
        const check=detector(base,zone,mode,profile);
        const track=gate?cameraGateTracker(gate):undefined;
        const state=await radio.desktop({action:'arm',mode,pin,directional:!!track});
        const id=state.id;
        running=(tile.side>1?tileName(tile)+' · ':'')+profile+' mode · Snapshots '+(pictures==='off'?'off':'enabled')+(fallWatch?' · Fall alerts on':'');
        let fresh=Date.now(),sent=0,pending=false;
        const heard=new Set<string>();
        function captureIncident(kind:string){
          if(!photos||!id||!shouldCapture(pictures,kind))return;
          void sample(snapshot).then(raw=>photos.save(id,kind,profile,pictures,raw)).catch(()=>photos.missed());
        }
        let reading=false,lastScan=0;
        async function scan(now:number){
          if(reading||vision==='off'||now-lastScan<(track?180:950)||!id)return;
          lastScan=now;reading=true;
          try{
            const size=track?await sample(v=>v instanceof HTMLVideoElement?[v.videoWidth,v.videoHeight]:[v.width,v.height]):undefined;
            const raw=await sample(cameraSample).catch(()=>undefined);
            const interactive=requested>0&&performance.now()-requested<1800;
            const result=raw?await engine.inspect({action:'sample',session:id,mode:vision,raw,interactive,profile,fallWatch}):noVision;
            if(track&&size&&result.bodies&&Date.now()-now<1200&&capture===browser&&radio.read().id===id){
              for(const crossing of track(trackingFeet(feet(result.bodies,size[0],size[1],true),result.support,size[0],size[1]),now)){
                await radio.desktop({action:'pulse',id,percent:0,signal:'intrusion',crossing,observedAt:now});
                if(sound)console.log('TONE');
              }
            }
            if(capture===browser&&radio.read().id===id&&result.detail&&vision==='family')
              current={id,detail:result.detail,at:performance.now()};
            for(const signal of [result.degraded?'visionLost' as const:undefined,result.signal,...(result.extra??[])]){
              if(!signal||track&&presenceOnly(signal)||heard.has(signal)||capture!==browser||radio.read().id!==id)continue;
              const updated=await radio.desktop({action:'pulse',id,percent:0,signal,observedAt:now});
              heard.add(signal);
              captureIncident(signal);
              if(sound&&signal!=='familySeen'&&updated.alarm===signal)console.log('TONE');
            }
          }finally{reading=false;}
        }
        async function tick(){
          if(pending||capture!==browser)return;
          if(radio.read().id!==id){await close();return;}
          pending=true;
          try{
            const raw=await measure();
            const now=Date.now();
            if(!raw){
              if(now-fresh>3500)throw Error('No frames');
              return;
            }
            fresh=now;
            void scan(now).catch(()=>undefined);
            const result=check(new Uint8Array(raw),now);
            if(now-sent<850&&(!result.signal||heard.has(result.signal)))return;
            sent=now;
            const updated=await radio.desktop({action:'pulse',id,percent:result.percent,signal:result.signal,observedAt:now,fresh:true});
            if(result.signal&&!heard.has(result.signal)){
              heard.add(result.signal);
              if(updated.events.some(e=>e.id===id&&e.kind===result.signal))captureIncident(result.signal);
              if(sound&&updated.alarm===result.signal)console.log('TONE');
            }
          }catch{
            if(capture===browser){
              await radio.desktop({action:'pulse',id,percent:0,signal:'lost'}).catch(()=>undefined);
              await close();
            }
          }finally{pending=false;}
        }
        interval=setInterval(()=>void tick(),200);
        return true;
      }catch{await close();return false;}
      finally{busy=false;}
    });
  }
  return {attach,close,status};
}
