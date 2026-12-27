import {InferenceSession,Tensor} from 'onnxruntime-node';
import {resolve} from 'node:path';

import {adapter,personSession} from './person-session';
import {personLimit} from '../../packages/core/src/gate';

const person=personSession(resolve('apps/vision/person.onnx'),adapter(process.env.RELAY_PERSON_PROVIDER));
export const personProvider=()=>person.status;
const sessions=new Map<string,InferenceSession>();
async function run(name:string,pixels:Float32Array,n:number) {
  if(name==='person'){
    const input=new Tensor('float32',pixels,[1,3,n,n]);
    try{return {output:await person.infer(input)} as Record<string,Float32Array>;}
    finally{input.dispose();}
  }
  let session=sessions.get(name);
  if(!session){
    session=await InferenceSession.create(resolve('apps/vision',name+'.onnx'),
      {executionProviders:['cpu'],intraOpNumThreads:2,interOpNumThreads:1});
    sessions.set(name,session);
  }
  const input=new Tensor('float32',pixels,[1,3,n,n]);
  try{
    const outputs=await session.run({[session.inputNames[0]]:input});
    const result:Record<string,Float32Array>={};
    for(const [key,value] of Object.entries(outputs)){
      result[key]=(value.data as Float32Array).slice();
      value.dispose();
    }
    return result;
  }finally{input.dispose();}
}

export type Box={x:number;y:number;w:number;h:number;score:number;points?:number[]};
export function overlaps(a:Box,b:Box){
  const dx=Math.max(0,Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2));
  const dy=Math.max(0,Math.min(a.y+a.h/2,b.y+b.h/2)-Math.max(a.y-a.h/2,b.y-b.h/2));
  return dx*dy>.45*(a.w*a.h+b.w*b.h-dx*dy);
}
// Both detectors accept unnormalised planar BGR. Preserve the camera aspect
// and project each grid, including the five landmarks, back into 416-space.
export async function proposals(rgb:Buffer,face:boolean){
  const size=face?640:416,area=size*size;
  const bgr=new Float32Array(3*area);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=4*(Math.floor(y*416/size)*416+Math.floor(x*416/size)),i=y*size+x;
    bgr[i]=rgb[p+2];bgr[area+i]=rgb[p+1];bgr[2*area+i]=rgb[p];
  }
  const out=await run(face?'face':'person',bgr,size);
  return decodeProposals(out,size,face);
}

export function decodeProposals(out:Record<string,Float32Array>,size:number,face:boolean){
  const boxes:Box[]=[];
  let offset=0;
  for(const stride of [8,16,32]){
    const side=size/stride,step=416/side;
    const pos=face?out['bbox_'+stride]:out.output;
    const cls=out['cls_'+stride],obj=out['obj_'+stride],kps=out['kps_'+stride];
    for(let i=0;i<side*side;i++){
      const j=face?i*4:(i+offset)*85;
      const score=face?Math.sqrt(cls[i]*obj[i]):pos[j+4]*pos[j+5];
      if(!Number.isFinite(score)||score<(face?.78:.2))continue;
      const col=i%side,row=Math.floor(i/side);
      const points=face?Array.from({length:10},(_,k)=>((k%2?row:col)+kps[i*10+k])*step):undefined;
      boxes.push({x:(col+pos[j])*step,y:(row+pos[j+1])*step,
        w:Math.exp(pos[j+2])*step,h:Math.exp(pos[j+3])*step,score,points});
    }
    offset+=side*side;
  }
  return boxes;
}
export async function detect(rgb:Buffer,face:boolean){
  const boxes=await proposals(rgb,face);
  return suppressBoxes(face?boxes:boxes.filter(b=>b.score>=.48),face);
}
// NMS runs once. Lower scores are for continuity only, never presence,
// identity, posture or group classification.
export function personBoxes(raw:Box[]){
  const all=suppressBoxes(raw.filter(b=>b.score>=.2),false);
  return {bodies:all.filter(b=>b.score>=.48),support:all.filter(b=>b.score<.5)};
}
export function suppressBoxes(boxes:Box[],face:boolean){
  const kept:Box[]=[];
  for(const box of boxes.sort((a,b)=>b.score-a.score)){
    if(!kept.some(b=>overlaps(box,b)))kept.push(box);
    if(kept.length===(face?2:personLimit))break;
  }
  return kept;
}

// Original Open Model Zoo ONNX weights expect normalized RGB, not BGR.
export async function spoofScore(rgb:Buffer,box:Box){
  const left=box.x-box.w/2,top=box.y-box.h/2;
  if(box.w<64||box.h<72||box.score<.88||left<0||top<0||
    left+box.w>416||top+box.h>416)return;
  const n=128,area=n*n,input=new Float32Array(3*area);
  const means=[151.2405,119.595,107.8395],scales=[63.0105,56.457,55.0035];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const sx=Math.floor(left+(x+.5)*box.w/n),sy=Math.floor(top+(y+.5)*box.h/n);
    const p=(sy*416+sx)*4;
    for(let c=0;c<3;c++)input[c*area+y*n+x]=(rgb[p+c]-means[c])/scales[c];
  }
  const out=(await run('anti-spoof-mn3',input,n)).output1;
  if(out.length!==2||!out.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||Math.abs(out[0]+out[1]-1)>.005)
    throw Error('Invalid presentation score');
  return out[1];
}

export function unit(v:number[]){
  const length=Math.hypot(...v);
  if(v.length!==128||!Number.isFinite(length)||!length)throw Error('Unsupported vector');
  return v.map(x=>x/length);
}
export function similarity(a:number[],b:number[]){return a.reduce((sum,x,i)=>sum+x*b[i],0);}
export async function feature(rgb:Buffer,box:Box) {
  if(box.score<.88||box.w<55||box.h<60)return;
  const p=box.points!;
  if(p[2]-p[0]<19||Math.abs(p[1]-p[3])>.58*(p[2]-p[0])||p[4]<p[0]||p[4]>p[2])return;
  const ref=[38.2946,51.6963,73.5318,51.5014,56.0252,71.7366,41.5493,92.3655,70.7299,92.2041];
  const avg=(v:number[],j:number)=>(v[j]+v[j+2]+v[j+4]+v[j+6]+v[j+8])/5;
  const x=avg(ref,0),y=avg(ref,1),u=avg(p,0),v=avg(p,1);
  let a=0,d=0,norm=0;
  for(let i=0;i<10;i+=2){
    const rx=ref[i]-x,ry=ref[i+1]-y;
    a+=rx*(p[i]-u)+ry*(p[i+1]-v);
    d+=rx*(p[i+1]-v)-ry*(p[i]-u);
    norm+=rx*rx+ry*ry;
  }
  a/=norm;d/=norm;
  const area=112*112,input=new Float32Array(3*area);
  let sum=0,sq=0,count=0;
  for(let i=0;i<area;i++){
    const dx=i%112-x,dy=Math.floor(i/112)-y;
    const sx=Math.round(u+a*dx-d*dy),sy=Math.round(v+d*dx+a*dy);
    if(sx<0||sy<0||sx>=416||sy>=416)continue;
    const px=4*(sy*416+sx);
    for(let j=0;j<3;j++)input[i+j*area]=rgb[px+j];
    const g=input[area+i];
    sum+=g;sq+=g*g;count++;
  }
  if(count<area*.92||sum/count<30||sum/count>230||sq/count-(sum/count)**2<150)return;
  return unit(Array.from((await run('family',input,112)).fc1));
}
