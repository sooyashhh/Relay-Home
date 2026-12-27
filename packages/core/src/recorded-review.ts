import {cameraGateTracker,feet,trackingFeet,validGate,type Gate} from './gate';
import {personTracks} from './person-tracks';

export const blockSize=4*1024*1024;
export const sampleMs=200;
export const maxFrames=30*60*1000/sampleMs;
export type Observation=[number,number,number,number]; // x, y, h, score in the 416 plane
export type Recording={
  format:'relay-local-nano-1';width:number;height:number;bytes:number;
  hashes:string[];frames:Observation[][];
};
export function parseRecording(value:unknown):Recording{
  const data=value as Recording;
  if(data?.format!=='relay-local-nano-1'||!Number.isSafeInteger(data.bytes)||data.bytes<=0||
    !Number.isInteger(data.width)||!Number.isInteger(data.height)||Math.max(data.width,data.height)!==416||
    Math.min(data.width,data.height)<96||!Array.isArray(data.hashes)||data.hashes.length!==Math.ceil(data.bytes/blockSize)||
    data.hashes.some(h=>typeof h!=='string'||!/^[0-9a-f]{64}$/.test(h))||
    !Array.isArray(data.frames)||!data.frames.length||data.frames.length>maxFrames||
    data.frames.some(row=>!Array.isArray(row)||row.length>12||row.some(b=>!Array.isArray(b)||b.length!==4||
      !b.every(Number.isFinite)||Math.abs(b[0])>832||Math.abs(b[1])>832||b[2]<=0||b[2]>1664||
      b[3]<.2||b[3]>1)))throw Error('Choose a valid Relay Home analysis file.');
  return data;
}
export function analyzeRecording(data:Recording,gate:Gate){
  if(!validGate(gate))throw Error('Invalid entrance');
  const track=cameraGateTracker(gate),markers=personTracks();
  const events:{ms:number;confidence:number}[]=[];
  const frames=data.frames.map((row,i)=>{
    const ms=i*sampleMs;
    const boxes=row.map(([x,y,h,score])=>({x,y,h,score}));
    const strong=boxes.filter(b=>b.score>=.48),support=boxes.filter(b=>b.score<.5);
    const points=feet(strong,data.width,data.height,true);
    const tentative=feet(markers.update(strong,support,ms,'recorded').filter(b=>b.tentative),data.width,data.height);
    for(const e of track(trackingFeet(points,support,data.width,data.height),ms,'nano'))
      events.push({ms,confidence:e.confidence});
    return {points,tentative};
  });
  return {frames,events};
}

// Sorted intervals of equal width. Give the earliest eligible detection to
// the earliest reference, never crediting a repeated alarm twice.
export function scoreEntries(text:string,observed:number[],duration:number){
  const parts=text.trim().split(/[\s,]+/);
  if(!text.trim())return;
  const expected=text.trim().toLowerCase()==='none'?[]:parts.map(s=>{
    if(!/^\d+(\.\d{1,3})?$/.test(s)||Number(s)*1000>=duration)throw Error('Use crossing times in seconds within this clip, or type none.');
    return Math.round(Number(s)*1000);
  }).sort((a,b)=>a-b);
  let index=0,hits=0;
  const missed:number[]=[],extras:number[]=[];
  for(const t of expected){
    while(index<observed.length&&observed[index]<t-400)extras.push(observed[index++]);
    if(index<observed.length&&observed[index]<=t+1600){hits++;index++;}
    else missed.push(t);
  }
  extras.push(...observed.slice(index));
  return {hits,missed,extras,precision:observed.length?hits/observed.length:null,recall:expected.length?hits/expected.length:null};
}
