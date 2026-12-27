import {associate} from '../packages/core/src/association';
import {gateTracker,type Foot} from '../packages/core/src/gate';

export type Label={id:number;x:number;y:number;height:number};
export type Direction='right'|'left';

// Full-rate ground truth. Require a continuous labelled trajectory from
// one side of the middle tenth to the other, independent of detector scores,
// ID assignment, camera sampling phase and production dwell timers.
export function reference(frames:Label[][],direction:Direction,fps=25){
  if(!Number.isFinite(fps)||fps<=0)throw Error('Invalid reference frame rate');
  const active=new Map<number,{last:number;crossed?:number}>();
  const times:number[]=[];
  for(const [i,people] of frames.entries())for(const p of people){
    const x=direction==='right'?p.x:1-p.x;
    if(x<=.45){active.set(p.id,{last:i});continue;}
    const state=active.get(p.id);
    if(!state||state.last!==i-1)continue;
    state.last=i;
    if(x<.5)state.crossed=undefined;
    else state.crossed??=Math.round(i*1000/fps);
    if(x>=.55&&state.crossed!==undefined){
      times.push(state.crossed);
      active.delete(p.id);
    }
  }
  return times.sort((a,b)=>a-b);
}
export function replay(frames:Foot[][],direction:Direction){
  const right=direction==='right',edge=right?1:0;
  const tick=gateTracker({a:{x:.5,y:right?0:1},b:{x:.5,y:right?1:0},
    area:[{x:.5,y:0},{x:edge,y:0},{x:edge,y:1},{x:.5,y:1}]});
  return frames.flatMap((points,i)=>tick(points,200*i).map(()=>200*i));
}
// Maximum cardinality first, minimum absolute timing error second.
// A matched pair costs <= 1, so a single spare costs more than all pairs.
export function matchTimes(expected:number[],observed:number[]){
  return associate(expected.map(t=>observed.map(p=>{
    const late=p-t;
    return late>=-400&&late<=1600?Math.abs(late)/1600:Infinity;
  })),expected.length+1);
}
export function compare(expected:number[],observed:number[]){
  const assignment=matchTimes(expected,observed);
  const delays=assignment.flatMap((j,i)=>j<0?[]:[observed[j]-expected[i]]);
  return {matched:delays.length,missed:expected.length-delays.length,
    extra:observed.length-delays.length,delays};
}
