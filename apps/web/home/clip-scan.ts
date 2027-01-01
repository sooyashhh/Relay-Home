import {clipWatch,type ClipConfig,type Finding} from '../../../packages/core/src/cctv-review';
import {sampleMs,maxFrames} from '../../../packages/core/src/recorded-review';
import type {VisionReply} from '../../../packages/core/src/camera-sample';
import type {Foot} from '../../../packages/core/src/gate';

type Options=ClipConfig&{token?:string;ai:boolean;family:boolean;fall:boolean;start:number;stop:number};
export type Result={ms:number;events:Finding[];points:Foot[];samples:number};

function seek(v:HTMLVideoElement,ms:number,signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    const failed=()=>end(Error('Video seeking failed. Try a local H.264 MP4.'));
    const abort=()=>end(signal.reason);
    const loaded=()=>{if(!v.seeking&&v.readyState>=2)end();};
    function end(error?:Error){
      clearTimeout(timer);
      v.removeEventListener('seeked',loaded);v.removeEventListener('loadeddata',loaded);
      v.removeEventListener('error',failed);signal.removeEventListener('abort',abort);
      if(error)reject(error);else resolve();
    }
    const timer=setTimeout(failed,12000);
    signal.addEventListener('abort',abort,{once:true});
    v.addEventListener('seeked',loaded);v.addEventListener('loadeddata',loaded);
    v.addEventListener('error',failed);
    if(v.currentTime===ms/1000&&!v.seeking&&v.readyState>=2)end();
    else v.currentTime=ms/1000;
  });
}

async function infer(raw:Uint8ClampedArray,id:string,ms:number,o:Options,signal:AbortSignal){
  const headers:Record<string,string>={'Content-Type':'application/octet-stream','X-Relay-Home':'1',
    'X-Review-Id':id,'X-Review-Time':String(ms),'X-Review-Profile':o.profile,
    'X-Review-Family':o.family?'1':'0','X-Review-Fall':o.fall?'1':'0'};
  if(o.token)headers.Authorization='Bearer '+o.token;
  const controller=new AbortController(),abort=()=>controller.abort();
  const timer=setTimeout(abort,16000);
  signal.addEventListener('abort',abort,{once:true});
  try{
    const response=await fetch(o.token?'/api/review':'/home/review',{method:'POST',headers,body:raw.buffer as ArrayBuffer,
      cache:'no-store',signal:controller.signal,redirect:'error'}).catch(()=>{throw Error('Check the Windows hub and Wi-Fi. Scan stopped.');});
    if(response.status===409)throw Error('The hub is busy. Live protection takes priority. Try later or switch off people checks.');
    if(response.status===401||response.status===403)throw Error('Access expired. Reconnect to the hub before testing.');
    if(!response.ok)throw Error('AI unavailable. Use the updated Windows hub or turn off people checks.');
    return await response.json() as VisionReply;
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
}

export async function scanClip(v:HTMLVideoElement,o:Options,signal:AbortSignal,report:(r:Result)=>void){
  const scale=416/Math.max(v.videoWidth,v.videoHeight);
  const w=Math.round(v.videoWidth*scale),h=Math.round(v.videoHeight*scale);
  if(!v.videoWidth||Math.min(w,h)<96||!Number.isFinite(o.start)||!Number.isFinite(o.stop)||
    o.start<0||o.stop>Math.ceil(v.duration*1000)||o.start>=o.stop||o.stop-o.start>sampleMs*maxFrames)
    throw Error('Choose a supported video and a range of up to 30 minutes.');
  const tick=clipWatch(o,o.start,w,h),id=crypto.randomUUID();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=416;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.fillStyle='#727272';ctx.fillRect(0,0,416,416);
  const events:Finding[]=[];
  let last=0,samples=0;
  v.pause();
  for(let ms=o.start;ms<o.stop;ms+=sampleMs){
    signal.throwIfAborted();
    await seek(v,ms,signal);
    signal.throwIfAborted();
    if(Math.abs(v.videoWidth/v.videoHeight-w/h)>.025)throw Error('The camera angle changed size. Use a constant-size export.');
    ctx.drawImage(v,0,0,w,h);
    const raw=ctx.getImageData(0,0,416,416).data,gray=new Uint8Array(96*54);
    for(let y=0;y<54;y++)for(let x=0;x<96;x++){
      const i=4*(Math.floor((y+.5)*h/54)*416+Math.floor((x+.5)*w/96));
      gray[y*96+x]=Math.floor((raw[i]*3+raw[i+1]*6+raw[i+2])/10);
    }
    const ai=o.ai?await infer(raw,id,ms-o.start,o,signal):undefined;
    signal.throwIfAborted();
    const result=tick(gray,ms,ai);
    events.push(...result.events);samples++;
    if(result.events.length||performance.now()-last>200||ms+sampleMs>=o.stop){
      last=performance.now();report({ms,samples,points:result.points,events:[...events]});
    }
  }
}
