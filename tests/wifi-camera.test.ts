import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultZone,detector} from '@relay/core';
import {phoneBitmap} from '../scripts/windows/phone-camera';

test('portrait and landscape browser frames retain top-left origin, stride and channels',()=>{
  for(const [w,h] of [[233,416],[416,233]]){
    const input=Buffer.alloc(w*h*4);
    input[0]=245;input[1]=125;input[2]=40;
    input[(h-1)*w*4]=91;
    const {bmp,gray}=phoneBitmap(w,h,input)!;
    const stride=(3*w+3)&~3,first=54+(h-1)*stride;
    assert.equal(bmp.readUInt32LE(2),54+h*stride);
    assert.equal(bmp.readUInt32LE(18),w);
    assert.equal(bmp.readUInt32LE(22),h);
    assert.deepEqual([...bmp.subarray(first,first+3)],[40,125,245]);
    assert.equal(bmp[56],91);
    assert.equal(gray.length,96*54);
  }
  for(const [w,h] of [[416,0],[416,90],[417,234],[234,415],[416,1.5],[NaN,416]])
    assert.equal(phoneBitmap(w,h,Buffer.alloc(0)),undefined);
  assert.equal(phoneBitmap(416,234,Buffer.alloc(416*234*4-1)),undefined);
});

function view(region:(x:number,y:number)=>boolean=()=>false){
  const w=416,h=234,source=Buffer.alloc(w*h*4);
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const offset=4*(row*w+col);
    const pattern=((row>>3)+(col>>3))%2?185:60;
    const value=region(col/w,row/h)?245-pattern:pattern;
    source.fill(value,offset,offset+3);
  }
  return phoneBitmap(w,h,source)!.gray;
}
const clear=view();
const changed=view((x,y)=>x>.29&&x<.71&&y>.29&&y<.71);
const moved=view(()=>true);
const bands=[0,1,2].map(n=>view((x,y)=>y>.30&&y<.70&&x>.28+n*.15&&x<.415+n*.15));
for(const mode of ['door','window'] as const){
  test('Wi-Fi '+mode+' distinguishes first and second crossings from stationary video',()=>{
    const read=detector(clear,defaultZone,mode);
    for(let i=0;i<=5;i++)assert.equal(read(clear,i*200).signal,null);
    const pass=(t:number)=>bands.map((frame,i)=>read(frame,t+i*200).signal);
    assert(pass(1200).includes(mode==='door'?'doorPass':'windowPass'));
    for(let i=0;i<6;i++)read(clear,1800+i*200);
    assert(pass(3000).includes('secondPass'));
  });
  test('Wi-Fi '+mode+' separates repeated attempts, obstruction, shift and lasting change',()=>{
    const sustained=(sample:Uint8Array)=>{
      const read=detector(clear,defaultZone,mode);
      return Array.from({length:30},(_,n)=>read(sample,n*200).signal);
    };
    assert(sustained(changed).includes(mode==='door'?'doorChange':'windowChange'));
    assert(sustained(moved).includes('sceneShift'));
    assert(sustained(new Uint8Array(clear.length)).includes('obscured'));
    const sensor=detector(clear,defaultZone,mode);
    const events=Array.from({length:20},(_,n)=>sensor(n%5===0?bands[1]:clear,n*200).signal);
    assert(events.includes('disturbance'));
    assert(events.includes('repeatAttempts'));
  });
}
test('Wi-Fi motion and item timers reject transients and accept sustained changes',()=>{
  for(const mode of ['motion','item'] as const){
    const sensor=detector(clear,defaultZone,mode);
    assert.equal(sensor(changed,0).signal,null);
    assert.equal(sensor(clear,200).signal,null);
    const events=Array.from({length:20},(_,n)=>sensor(mode==='motion'&&n%2?clear:changed,500+n*200).signal);
    assert(events.includes(mode==='motion'?'movement':'changed'));
  }
});
