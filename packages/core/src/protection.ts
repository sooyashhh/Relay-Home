export const profiles=['Home','Away','Night'] as const;
export type Profile=typeof profiles[number];
export const policy={
  Home:{linger:30,visits:3,bursts:4,delay:8},
  Away:{linger:15,visits:3,bursts:3,delay:0},
  Night:{linger:8,visits:2,bursts:3,delay:0},
};
export const protectionHelp=(p:Profile)=>{
  const a=policy[p];
  return (a.delay?'Wait 8 s on unclear identity. ':'Alert on confirmed person activity. ')+
    'Flag lingering at '+a.linger+' s, '+a.visits+' visits or '+a.bursts+' entry bursts in 90 s.';
};
export type PatternAlert='loitering'|'returnVisits'|'possibleFall';
export const captureChoices=['off','priority'] as const;
export type CaptureChoice=typeof captureChoices[number];
export const captureNames={off:'Off',priority:'Restricted incidents only'};
// A visit, crossing, unidentified face or opening a door is never enough.
// Keep this positive list in sync with the native Android storage boundary.
const evidenceKinds=new Set(['sceneShift','obscured','replayRisk','repeatAttempts']);
export function shouldCapture(choice:CaptureChoice,key:string){
  return choice==='priority'&&evidenceKinds.has(key);
}

// A visit needs confirmed presence. Missing inference and the absence of a
// person are different. Only explicit clear views can separate visits.
export class VisitTracker {
  private start=-1;
  private last=-1;
  private clearAt=-1;
  private visits:number[]=[];
  private reported=false;
  observe(kind:string|undefined,empty:boolean,now:number,profile:Profile){
    const rule=policy[profile];
    if(this.last>=0&&(now<=this.last||now-this.last>3500||kind==='visionLost')){
      this.start=this.clearAt=-1;this.visits=[];this.reported=false;
    }
    this.last=now;
    this.visits=this.visits.filter(t=>now-t<=90000);
    const extra:PatternAlert[]=[];
    if(kind==='familySeen'){
      this.start=this.clearAt=-1;this.reported=false;
      return {extra,quiet:false};
    }
    if(empty){
      if(this.clearAt<0)this.clearAt=now;
      if(now-this.clearAt>=3500){this.start=-1;this.reported=false;}
    }else if(kind&&['personSeen','unmatched','groupSeen','replayRisk'].includes(kind)){
      this.clearAt=-1;
      if(this.start<0){
        this.start=now;this.visits.push(now);
        if(this.visits.length>=rule.visits)extra.push('returnVisits');
      }
      if(!this.reported&&now-this.start>=rule.linger*1000){
        extra.push('loitering');this.reported=true;
      }
    }
    return {extra,quiet:kind==='personSeen'&&this.start>=0&&now-this.start<rule.delay*1000};
  }
}
