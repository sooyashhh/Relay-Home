import {feet,gateTracker,type Gate,type Crossing} from './gate';

type Body={x:number;y:number;h:number;score:number};
type Pair=[Body[],Body[]];

// An independent, conservative supplement. Never alter an existing Nano
// assignment. Require two independently confirmed inward paths on a clear
// primary stream. Never carry an approach over an interruption.
export function recoveryGate(gate:Gate){
  const paths=[gateTracker(gate),gateTracker(gate)];
  const pending:{at:number;entry:Crossing}[][]=[[],[]];
  let last=-1,blockedUntil=-1;
  function interrupt(){
    paths.forEach(path=>path.interrupt());
    for(const q of pending)q.length=0;
  }
  function tick(primary:boolean,extra:Pair|undefined,w:number,h:number,now:number){
    const out:Crossing[]=[];
    if(!Number.isFinite(now)||now<=last)return out;
    if(now-last>1250)interrupt();
    last=now;
    if(primary)blockedUntil=now+1250;
    if(now<=blockedUntil||!extra){interrupt();return out;}
    for(const q of pending)while(q.length&&now-q[0].at>400)q.shift();
    for(const [i,bodies] of extra.entries()){
      for(const entry of paths[i](feet(bodies,w,h,true),now)){
        const other=pending[1-i].shift();
        if(!other){pending[i].push({entry,at:now});continue;}
        const base=i===0?entry:other.entry;
        out.push({...base,trackId:base.trackId+2**33,confidence:Math.min(entry.confidence,other.entry.confidence)});
      }
    }
    return out;
  }
  return Object.assign(tick,{interrupt});
}
