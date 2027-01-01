import {execFile} from 'node:child_process';
import {z} from 'zod';
import {isWholeFrame,watchModes} from '../../packages/core/src/watch';
import {profiles,captureChoices} from '../../packages/core/src/protection';
import type {incidentPhotos} from './photos';

const unit=z.number().min(0).max(1);
const zone=z.strictObject({x:unit,y:unit,width:unit.min(.15),height:unit.min(.15)})
  .refine(a=>isWholeFrame(a)||a.width<=.9&&a.height<=.9)
  .refine(a=>a.x+a.width<=1.00001&&a.y+a.height<=1.00001);
const stream=z.uuid(),pin=z.string().regex(/^\d{6}$/);
export const phoneCommand=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('phoneStart')}),
  z.strictObject({action:z.literal('phoneStop'),stream}),
  z.strictObject({action:z.literal('phoneVisitor'),stream,id:z.uuid(),pin}),
  z.strictObject({action:z.literal('phoneArm'),stream,pin,gate:z.unknown(),mode:z.enum(watchModes),directional:z.boolean(),
    zone,profile:z.enum(profiles),family:z.boolean(),fallWatch:z.boolean(),pictures:z.enum(captureChoices),sound:z.boolean()})
    .refine(a=>!isWholeFrame(a.zone)||a.mode==='motion'&&!a.directional),
]);
export type CameraSettings=Extract<z.infer<typeof phoneCommand>,{action:'phoneArm'}>;

// The phone sends only tightly packed canvas pixels. Never accept a bitmap
// header, codec, camera URL, local path or detection claim from the sender.
export function phoneBitmap(w:number,h:number,rgba:Buffer){
  if(!Number.isInteger(w)||!Number.isInteger(h)||Math.max(w,h)!==416||Math.min(w,h)<96||
    !Buffer.isBuffer(rgba)||rgba.length!==4*w*h)return;
  const stride=(w*3+3)&~3;
  const bmp=Buffer.alloc(54+stride*h);
  bmp.write('BM');bmp.writeUInt32LE(bmp.length,2);bmp.writeUInt32LE(54,10);
  bmp.writeUInt32LE(40,14);bmp.writeInt32LE(w,18);bmp.writeInt32LE(h,22);
  bmp.writeUInt16LE(1,26);bmp.writeUInt16LE(24,28);bmp.writeUInt32LE(stride*h,34);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=(y*w+x)*4,i=54+(h-1-y)*stride+x*3;
    bmp[i]=rgba[at+2];bmp[i+1]=rgba[at+1];bmp[i+2]=rgba[at];
  }
  const gray=new Uint8Array(96*54);
  for(let y=0;y<54;y++)for(let x=0;x<96;x++){
    const i=4*(Math.floor((y+.5)*h/54)*w+Math.floor((x+.5)*w/96));
    gray[y*96+x]=Math.floor((3*rgba[i]+6*rgba[i+1]+rgba[i+2])/10);
  }
  return {bmp,gray};
}

export function capturePhone(decoder:string,photos:ReturnType<typeof incidentPhotos>,image:Buffer,
  id:string,kind:string,profile:CameraSettings['profile']){
  const child=execFile(decoder,['-loglevel','error','-f','image2pipe','-vcodec','bmp','-i','pipe:0',
    '-frames:v','1','-f','image2pipe','-vcodec','mjpeg','pipe:1'],{encoding:'buffer',timeout:6000,windowsHide:true,maxBuffer:800000},
    (err,data)=>{
      if(err||!data.length){photos.missed();return;}
      photos.save(id,kind,profile,'priority','data:image/jpeg;base64,'+data.toString('base64'));
    });
  child.stdin?.on('error',()=>photos.missed());
  child.stdin?.end(image);
}
