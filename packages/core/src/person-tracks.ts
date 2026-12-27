import {associate} from './association';
import {personLimit} from './gate';

export type PersonBox={x:number;y:number;h:number;score:number};
type Track={id:number;box:PersonBox;at:number;vx:number;vy:number;established:boolean};
const lifetime=600;
const valid=(b:PersonBox)=>[b.x,b.y,b.h,b.score].every(Number.isFinite)&&b.h>0&&b.score<=1;

// All coordinates are in the same 416-pixel plane. Keep weak matches out
// of the motion estimate so they cannot steer the next strong assignment.
function cost(box:PersonBox,t:Track,now:number,weak:boolean){
  const scale=Math.abs(Math.log(box.h/t.box.h));
  const dt=Math.min(400,now-t.at);
  const distance=Math.hypot(box.x-t.box.x-dt*t.vx,box.y-t.box.y-dt*t.vy);
  const relative=distance/Math.min(box.h,t.box.h);
  if(weak&&(!t.established||relative>.32||scale>.35))return Infinity;
  if(scale>.55||relative>.7)return Infinity;
  return relative+.4*scale+(now-t.at)/4000;
}

export function personTracks(){
  let tracks:Track[]=[],last=-1,serial=0,source='';
  function clear(){tracks=[];last=-1;source='';}
  function update<T extends PersonBox>(bodies:T[],support:T[],now:number,key:string){
    if(!Number.isFinite(now)||now<0||!key){clear();return [];}
    if(source!==key)clear();
    if(now<=last)return [];
    last=now;source=key;
    tracks=tracks.filter(t=>now-t.at<=lifetime);
    const strong=bodies.filter(b=>valid(b)&&b.score>=.48).slice(0,personLimit);
    const matches=associate(strong.map(b=>tracks.map(t=>cost(b,t,now,false))),.85);
    const free=tracks.filter((_,i)=>!matches.includes(i)&&tracks[i].established);
    const current=strong.map((b,i)=>{
      let t=tracks[matches[i]];
      if(!t){
        t={id:++serial,at:now,box:b,vx:0,vy:0,established:false};
        tracks.push(t);
      }else{
        const dt=now-t.at;
        const gain=t.established ? .6 : 1;
        t.vx+=gain*((b.x-t.box.x)/dt-t.vx);
        t.vy+=gain*((b.y-t.box.y)/dt-t.vy);
        t.box=b;t.at=now;t.established=true;
      }
      return {...b,track:t.id,tentative:false};
    });
    // Never displace a strong box. An ambiguous association is a gap.
    const weak=support.filter(b=>valid(b)&&b.score>=.2&&b.score<.48).slice(0,personLimit-current.length);
    const choices=weak.map(b=>{
      const row=free.map(t=>cost(b,t,now,true));
      const [first,second]=row.filter(Number.isFinite).sort((a,b)=>a-b);
      return second!==undefined&&second-first<.10?row.map(()=>Infinity):row;
    });
    const extra=associate(choices,.65);
    for(const [i,index] of extra.entries()){
      if(index>=0)current.push({...weak[i],track:free[index].id,tentative:true});
    }
    // Prefer recent observations on a rapid source change.
    if(tracks.length>4*personLimit)tracks.sort((a,b)=>b.at-a.at).length=4*personLimit;
    return current;
  }
  return {update,clear};
}
