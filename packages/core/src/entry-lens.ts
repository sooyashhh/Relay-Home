import type {WatchSignal,Zone} from './watch';
import {policy,type Profile} from './protection';

// The same algorithm runs in EntryLens.kt when Android has no React screen.
// Band order works in either camera orientation. No face, image or audio is saved.
export function entryLens(base:Uint8Array, zone:Zone, mode:'door'|'window',profile:Profile='Away'){
  let attempts:number[]=[];
  const w=96,h=54;
  if(base.length!==w*h)throw Error('Invalid frame');
  const bands=new Int8Array(base.length).fill(-1),sizes=new Int32Array(6);
  const area=new Int32Array(9),detailSince=new Float64Array(9).fill(-1);
  let count=0;
  for(let i=0;i<base.length;i++){
    const x=((i%w+.5)/w-zone.x)/zone.width,y=((Math.floor(i/w)+.5)/h-zone.y)/zone.height;
    if(x<0||x>=1||y<0||y>=1)continue;
    const col=Math.floor(3*x),row=Math.floor(3*y);
    bands[i]=row*3+col;area[bands[i]]++;sizes[col]++;sizes[3+row]++;count++;
  }
  const outside=base.length-count;
  if(!outside||sizes.some(n=>!n))throw Error('Select a visible area with space around it');
  const seen=new Set<WatchSignal>();
  const tracks=[0,1].map(()=>({from:-1,at:0,mid:false}));
  let previous=base,last=-1,blind=-1,wide=-1,changed=-1,moving=-1,quiet=-1;
  let latched=false,crossed=false,burst=-1,lastMotion=-1;
  function resetMotion(){
    attempts=[];
    for(const t of tracks){t.from=-1;t.mid=false;}
    moving=quiet=lastMotion=burst=-1;latched=false;detailSince.fill(-1);
  }
  return (frame:Uint8Array,now:number)=>{
    if(frame.length!==base.length)throw Error('Invalid camera sample');
    if(now<=last||last<0||now-last>1250){
      resetMotion();blind=wide=changed=-1;previous=frame;
    }
    last=now;
    let bias=0,delta=0,total=0,squares=0;
    for(let i=0;i<frame.length;i++){
      if(bands[i]===-1){bias+=frame[i]-base[i];delta+=frame[i]-previous[i];}
      else {total+=frame[i];squares+=frame[i]*frame[i];}
    }
    bias=Math.max(-42,Math.min(42,bias/outside));delta=Math.max(-42,Math.min(42,delta/outside));
    const hits=[0,0,0,0,0,0];
    const edges=new Int32Array(9),altered=new Int32Array(9);
    let moved=0,different=0,surround=0;
    for(let i=0;i<frame.length;i++){
      const a=bands[i],diff=Math.abs(frame[i]-base[i]-bias)>29;
      if(a<0){if(diff)surround++;continue;}
      if(diff){
        different++;altered[a]++;
        // A local shape change changes contrast with neighbouring pixels.
        // Uniform brightness shifts cancel in these differences.
        const d=frame[i]-base[i];
        if((i%w>0&&Math.abs(d-frame[i-1]+base[i-1])>38)||
          (i>=w&&Math.abs(d-frame[i-w]+base[i-w])>38))edges[a]++;
      }
      if(Math.abs(frame[i]-previous[i]-delta)>23){
        moved++;hits[a%3]++;hits[3+Math.floor(a/3)]++;
      }
    }
    previous=frame;
    const mean=total/count,obscured=mean<12||mean>246||squares/count-mean*mean<13;
    const percent=Math.round(100*different/count);
    const report=(s:WatchSignal|null)=>{
      const signal=s&&!seen.has(s)?s:null;
      if(signal)seen.add(signal);
      return {percent,signal,obscured};
    };
    if(obscured){
      if(blind<0)blind=now;
      changed=wide=-1;resetMotion();
      return report(now-blind>=1500?'obscured':null);
    }
    blind=-1;
    const global=surround*100>=outside*43;
    if(global){
      if(wide<0)wide=now;
      resetMotion();changed=-1;
      return report(now-wide>=1800?'sceneShift':null);
    }
    wide=-1;
    if(percent<18)changed=-1;else if(changed<0)changed=now;
    const active=moved*100>=count*6;
    let detail=false;
    for(let i=0;i<9;i++){
      const stable=!active&&percent<18&&altered[i]*100>=area[i]*18&&edges[i]>=Math.max(4,area[i]*.08);
      if(!stable)detailSince[i]=-1;
      else if(detailSince[i]<0)detailSince[i]=now;
      else if(now-detailSince[i]>=4000)detail=true;
    }
    let pass=false,repeated=false;
    if(!active){
      if(quiet<0)quiet=now;
      if(now-quiet>=600){latched=false;moving=-1;}
      if(now-quiet>=900)for(const t of tracks)t.from=-1;
    }else{
      if(moving<0)moving=now;
      if(!latched){
        for(let axis=0;axis<2;axis++){
          const t=tracks[axis],k=axis*3;
          const hit=(i:number)=>hits[k+i]*100>=sizes[k+i]*14;
          const left=hit(0),right=hit(2);
          if(t.from>=0&&now-t.at>2600)t.from=-1;
          if(t.from<0){
            if(left!==right){t.from=left?0:2;t.at=now;t.mid=hit(1);}
          }else{
            t.mid=t.mid||hit(1);
            if(t.mid&&now-t.at>=160&&hit(2-t.from)&&!hit(t.from))pass=true;
          }
        }
        if(pass){
          latched=true;burst=-1;
          for(const t of tracks)t.from=-1;
        }else if(moved*100>=count*10&&(lastMotion<0||now-lastMotion>=700)){
          attempts=attempts.filter(t=>now-t<=90000);
          attempts.push(now);
          repeated=burst>=0&&now-burst<=4000;burst=now;
        }
      }
      quiet=-1;lastMotion=now;
    }
    if(pass){
      const signal=crossed?'secondPass':mode==='door'?'doorPass':'windowPass';
      crossed=true;return report(signal);
    }
    if(changed>=0&&now-changed>=5000&&!seen.has(mode==='door'?'doorChange':'windowChange'))
      return report(mode==='door'?'doorChange':'windowChange');
    if(repeated&&!seen.has('disturbance'))return report('disturbance');
    if(attempts.length>=policy[profile].bursts&&!seen.has('repeatAttempts'))return report('repeatAttempts');
    if(detail&&!seen.has('detailChange'))return report('detailChange');
    if(moving>=0&&now-moving>=3200&&active)return report('sustained');
    return report(null);
  };
}
