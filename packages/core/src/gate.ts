import {associate} from './association';

export type Point={x:number;y:number};
export type Foot=Point & {confidence:number;height?:number;support?:true};
export type Gate={a:Point;b:Point;area:Point[]};
export type Crossing={trackId:number;ordinal:number;confidence:number};
export const personLimit=12;

// A full list cannot establish a headcount. Missing analysis is not zero people.
export function cameraCoverage(count:number,healthy:boolean,limited=false){
  if(!healthy)return {label:'Analysis unavailable',warning:''};
  if(limited||count>=personLimit)return {
    label:'Crowded view',warning:'Some people may be missed. Check the live video.'};
  return {label:count?count+' detected':'No person detected',warning:''};
}
export const defaultGate:Gate={
  a:{x:.46,y:.16},b:{x:.46,y:.88},
  area:[{x:.46,y:.16},{x:.92,y:.16},{x:.92,y:.88},{x:.46,y:.88}],
};
export function fullHeightGate(right=true):Gate{
  const edge=right?1:0;
  return {a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
    area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]};
}
export function isFullHeight(g:Gate){
  const preset=fullHeightGate(g.a.y<g.b.y);
  const expected=[preset.a,preset.b,...preset.area];
  return g.area.length===4&&[g.a,g.b,...g.area].every((p,i)=>p.x===expected[i].x&&p.y===expected[i].y);
}
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y);
function side({a,b}:Gate,p:Point){
  return ((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x))/distance(a,b);
}
function contains(area:Point[],p:Point){
  let inside=false;
  area.forEach((a,i)=>{
    const b=area[(i+1)%area.length];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  });
  return inside;
}
export function validGate(g:Gate){
  const {area,a,b}=g;
  if(distance(a,b)<.1||area.length!==4||![a,b,...area].every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))return false;
  // A convex quadrilateral avoids crossed edges and ambiguous interiors.
  const turns=area.map((v,i)=>side({a:v,b:area[(i+1)%4],area},area[(i+2)%4]));
  return (turns.every(x=>x>.03)||turns.every(x=>x<-.03))&&area.some(p=>side(g,p)>.06);
}
function through(g:Gate,p:Point,q:Point){
  const {a,b}=g,t=side(g,p)/(side(g,p)-side(g,q));
  const x=p.x+t*(q.x-p.x),y=p.y+t*(q.y-p.y);
  const u=((x-a.x)*(b.x-a.x)+(y-a.y)*(b.y-a.y))/distance(a,b)**2;
  return u>=0&&u<=1;
}

// YOLOX uses a 416 square with padding on the bottom or right. Use the
// displayed, already rotated and cropped tile dimensions, never the CSS box.
export function feet(boxes:{x:number;y:number;h:number;score:number}[],w:number,h:number,withHeight=false):Foot[]{
  const unit=Math.max(w,h)/416;
  return boxes.map(b=>({x:b.x*unit/w,y:Math.min(1,(b.y+b.h/2)*unit/h),confidence:b.score,
    ...(withHeight&&b.h>0?{height:b.h*unit/h}:{})}));
}
export function trackingFeet(points:Foot[],support:Parameters<typeof feet>[0]|undefined,w:number,h:number):Foot[]{
  if(!support?.length)return points;
  return [...points,...feet(support,w,h,true).filter(p=>p.confidence<.5).map(p=>({...p,support:true as const}))];
}
type Track={id:number;at:number;strong:number;p:Foot;vx:number;vy:number;outside?:number;qualified?:boolean;
  passed?:boolean;inside?:number;ordinal:number};
function trackPaths(g:Gate,limit:12|32,aspect?:number){
  if(!validGate(g))throw Error('Check the entry line and protected area');
  let tracks:Track[]=[],last=-1,serial=0;
  function tick(points:Foot[],now:number):Crossing[]{
    if(!Number.isFinite(now)||now<=last)return [];
    last=now;
    tracks=tracks.filter(t=>now-t.strong<=1250);
    const valid=points.filter(p=>p.confidence>=.2&&p.confidence<=1&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);
    const observations=valid.filter(p=>p.confidence>=.5).slice(0,limit);
    const cost=(p:Foot,t:Track)=>{
      const age=now-t.at,dt=Math.min(500,age);
      const residual=distance({x:t.p.x+dt*t.vx,y:t.p.y+dt*t.vy},p);
      const step=distance(t.p,p);
      if(residual>.12+dt*.00055||step>.4)return Infinity;
      // On a fixed camera, a short image jump can span several distant
      // people. Express it in body heights with a margin for box jitter.
      if(aspect&&p.height&&t.p.height){
        const displacement=Math.hypot((p.x-t.p.x)*aspect,p.y-t.p.y);
        if(displacement>(.25+4*age/1000)*Math.max(p.height,t.p.height))return Infinity;
      }
      // A sudden change in box scale is weak evidence of a different
      // subject. Penalize gradual changes and reject implausible jumps.
      const ratio=p.height&&t.p.height?Math.abs(Math.log(p.height/t.p.height)):0;
      if(!Number.isFinite(ratio)||ratio>Math.log(1.7))return Infinity;
      return residual+.15*step+.3*ratio+.00008*age;
    };
    // During overlap consider a second, weaker box only for an established
    // approach. Penalize it and assign jointly so two people cannot both
    // inherit the one strong detection.
    observations.push(...valid.filter(p=>p.support&&p.confidence<.5).slice(0,limit-observations.length));
    const matches=associate(observations.map(p=>tracks.map(t=>p.confidence>=.5?cost(p,t):
      !t.qualified?Infinity:cost(p,t)+.12)),.45);
    const entries:Crossing[]=[];
    for(const [index,p] of observations.entries()){
      let t=tracks[matches[index]];
      if(!t){
        if(p.confidence<.5)continue;
        t={id:++serial,at:now,strong:now,p,vx:0,vy:0,ordinal:0};
        tracks.push(t);
      }else{
        const elapsed=now-t.at;
        const from=side(g,t.p),to=side(g,p);
        // A quick approach may cross between camera samples. Require two
        // outside observations and 180 ms before the interpolated crossing.
        if(!t.qualified&&t.outside!==undefined&&t.at>t.outside&&from<-.035&&to>0&&
           elapsed<=350&&t.at-t.outside+elapsed*(-from)/(to-from)>=180)t.qualified=true;
        // Dwell is measured outside the deadband, but the intersection
        // belongs to the actual step across the line. A chord skipping
        // near-line samples can cut a corner around either endpoint.
        if(t.qualified&&from<=0&&to>0)t.passed=through(g,t.p,p);
        t.vx=(p.x-t.p.x)/elapsed;
        t.vy=(p.y-t.p.y)/elapsed;
        t.at=now;t.p=p;
        if(p.confidence>=.5)t.strong=now;
      }
      const d=side(g,p);
      if(d<-.035){
        t.inside=undefined;t.passed=false;
        t.outside??=now;
        if(now-t.outside>=180)t.qualified=true;
      }else if(d>.035){
        t.outside=undefined;
        if(!t.passed){t.qualified=false;continue;}
        if(!contains(g.area,p)){t.inside=undefined;continue;}
        t.inside??=now;
        if(now-t.inside>=220&&p.confidence>=.5){
          entries.push({trackId:t.id,ordinal:++t.ordinal,confidence:p.confidence});
          t.qualified=false;t.inside=undefined;t.passed=false;
        }
      }else{
        t.outside=undefined;t.inside=undefined;
      }
    }
    if(tracks.length>64)tracks=tracks.sort((a,b)=>b.at-a.at).slice(0,64);
    return entries;
  }
  // Explicit feed loss is different from a person being briefly hidden.
  // Never reuse track IDs within a watch, even after the camera returns.
  return Object.assign(tick,{interrupt(){tracks=[];}});
}

export function gateTracker(g:Gate,limit:12|32=personLimit,aspect?:number){
  // A weak body proposal can redirect the global assignment during a merge.
  // Keep a strong-only hypothesis so that association cannot erase an
  // otherwise confirmed crossing. Match reports across hypotheses only,
  // one for one. Two entries from the same hypothesis remain distinct.
  const direct=trackPaths(g,limit,aspect),assisted=trackPaths(g,limit,aspect);
  const waiting:[number[],number[]]=[[],[]];
  let source='nano';
  const tick=(points:Foot[],now:number,detector:'nano'|'wide'='nano')=>{
    if(!Number.isFinite(now))return [];
    // A model switch changes both the box geometry and association support.
    // Don't turn half an approach from each source into a crossing.
    if(detector!==source){interrupt();source=detector;}
    const a=assisted(points,now),b=direct(points.filter(p=>!p.support),now);
    const entries:Crossing[]=[];
    for(const queue of waiting)while(queue.length&&now-queue[0]>1250)queue.shift();
    for(const [side,claims] of [a,b].entries()){
      for(const c of claims){
        if(waiting[1-side].length){waiting[1-side].shift();continue;}
        waiting[side].push(now);
        // Keep the fallback namespace disjoint for server deduplication.
        entries.push(side?{...c,trackId:c.trackId+2**32}:c);
      }
    }
    return entries;
  };
  function interrupt(){
    direct.interrupt();assisted.interrupt();waiting[0].length=waiting[1].length=0;
  }
  return Object.assign(tick,{interrupt});
}

// Keep the research baseline reproducible. Only the explicit full-frame
// preset includes Nano's clipped feet on the last row. A hand-drawn zone
// must never expand, and the wide model regressed under this rule.
export function cameraGateTracker(g:Gate){
  const track=gateTracker(g);
  if(!isFullHeight(g))return track;
  const tick=(points:Foot[],now:number,detector:'nano'|'wide'='nano')=>{
    const inside=detector==='wide'?points:points.map(p=>p.y===1?{...p,y:1-Number.EPSILON}:p);
    return track(inside,now,detector);
  };
  return Object.assign(tick,{interrupt:track.interrupt});
}
