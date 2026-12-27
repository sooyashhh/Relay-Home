import type {Profile,PatternAlert} from './protection';
export type VisionMode='off'|'people'|'family';
export type VisionRequest={action:'sample'|'list'|'add'|'remove'|'clear'|'status';session:string;mode?:VisionMode;raw?:string;name?:string;interactive?:boolean;profile?:Profile;fallWatch?:boolean;directional?:boolean};
export type VisionReply={
  personBackend?:'cpu'|'dml';
  directionalSupport?:{x:number;y:number;h:number;score:number}[];
  directionalBodies?:{x:number;y:number;h:number;score:number}[];
  bodies?:{x:number;y:number;h:number;score:number}[];
  support?:{x:number;y:number;h:number;score:number}[];
  extra?:PatternAlert[];empty?:boolean;
  detail?:string;signal?:'personSeen'|'unmatched'|'groupSeen'|'replayRisk'|'visionLost'|'familySeen';
  names?:string[];ready?:boolean;error?:string;degraded?:boolean;
};
// Self-contained for the private tray page as well as the visible preview.
// Raw RGBA goes to the local desktop binding only, never to HTTP or Wi-Fi.
export function cameraSample(video?:HTMLVideoElement|HTMLCanvasElement){
  const v=video??document.querySelector('video');
  if(!v||v instanceof HTMLVideoElement&&v.readyState<2)return;
  const w=v instanceof HTMLVideoElement?v.videoWidth:v.width,h=v instanceof HTMLVideoElement?v.videoHeight:v.height;
  if(!w||!h)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=416;
  const c=canvas.getContext('2d',{willReadFrequently:true})!;
  c.fillStyle='#727272';c.fillRect(0,0,416,416);
  const scale=416/Math.max(w,h);
  c.drawImage(v,0,0,Math.round(scale*w),Math.round(scale*h));
  const data=c.getImageData(0,0,416,416).data;
  let bytes='';
  for(let i=0;i<data.length;i+=8192)bytes+=String.fromCharCode(...data.subarray(i,i+8192));
  return btoa(bytes);
}

// A single incident still. Only called after an opted-in live event.
export function snapshot(video?:HTMLVideoElement|HTMLCanvasElement){
  const v=video??document.querySelector('video');
  if(!v||v instanceof HTMLVideoElement&&(v.readyState<2||!(v.srcObject instanceof MediaStream)||
    !v.srcObject.active||v.srcObject.getVideoTracks()[0]?.muted))return '';
  const w=v instanceof HTMLVideoElement?v.videoWidth:v.width,h=v instanceof HTMLVideoElement?v.videoHeight:v.height;
  if(!w||!h)return '';
  const scale=Math.min(1,800/Math.max(w,h));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(scale*w);canvas.height=Math.round(scale*h);
  canvas.getContext('2d')!.drawImage(v,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.84);
}
