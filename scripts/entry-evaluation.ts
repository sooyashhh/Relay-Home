import { defaultGate, gateTracker, type Foot } from '@relay/core';
import { createWatch } from '../apps/server/src/watch';

export type Frame = { at: number; motion: boolean; people: Foot[] };
export type Trial = { id: string; scenario: string; entry: boolean; frames: Frame[] };
export const policies = ['motion', 'person', 'directional'] as const;
type Policy = typeof policies[number];
export type Result = Omit<Trial,'frames'> & {
  policy: Policy;
  firstMs: number | null;
  alarms: number;
};

// Labels come from the scripted scene, never from the tracker output.
// null means no observable person, even if the ground-truth actor is moving.
const path = [.18,.25,.33,.41,.49,.56,.64,.72,.78];
const scenes: [string,boolean,(number|null)[]][] = [
  ['walk-in',true,path],
  ['brief-gap',true,[.18,.25,.33,null,.49,.56,.64,.72,.78]],
  ['fast-entry',true,[.18,.34,.52,.70,.81,.83,.82,.82,.81]],
  ['late-detection',true,[null,null,null,null,null,.56,.64,.72,.78]],
  ['confidence-drop',true,path],
  ['walk-out',false,[...path].reverse()],
  ['parallel-pass',false,[.29,.3,.31,.3,.29,.28,.28,.28,.29]],
  ['beyond-end',false,path],
  ['approach-return',false,[.18,.25,.33,.41,.44,.41,.33,.25,.18]],
  ['moving-shadow',false,Array(9).fill(null)],
  ['empty',false,Array(9).fill(null)],
  // Two separate people replace one another near the line. Neither enters.
  ['identity-swap',false,[.18,.25,.33,.39,null,.54,.61,.67,.73]],
];

export function trials(): Trial[] {
  return scenes.flatMap(([scenario,entry,xs])=>Array.from({length:10},(_,i)=>{
    const step = 160 + 15*i;
    const frames = xs.map((x,j)=>{
      const y = scenario==='beyond-end' ? .94 : scenario==='parallel-pass' ? .21+j*.07 : .32+.035*i;
      const confidence = scenario==='confidence-drop' && j>=4 ? .25+.04*i : .89;
      const people = x===null ? [] : [{x:x+.006*Math.sin(3*i+j),y,confidence}];
      return {at:j*step,motion:j>0 && scenario!=='empty',people};
    });
    return {id:scenario+'-'+(i+1),scenario,entry,frames};
  }));
}

export async function evaluate(trial:Trial,policy:Policy): Promise<Result> {
  const {id,scenario,entry,frames}=trial;
  const track=gateTracker(defaultGate);
  let now=0, alarms=0;
  let firstMs:number|null=null;
  const watch=await createWatch({
    watchEvents:async()=>[],
    recordWatch:async event=>{
      if(event.observation?.sourceKind!=='replay') throw Error('Unexpected live observation');
      if(['movement','personSeen','intrusion'].includes(event.kind)){
        firstMs??=now;
        alarms++;
      }
    },
  },()=>{},()=>now,'replay');
  const state=await watch.act({action:'arm',mode:'motion',pin:'432187',directional:policy==='directional'});
  for(const frame of frames){
    now=frame.at;
    const crossings=policy==='directional'?track(frame.people,now):[];
    const present=frame.people.some(p=>p.confidence>=.5);
    const signal=policy==='motion'?(frame.motion?'movement':null):(present?'personSeen':null);
    const pulse={action:'pulse',id:state.id,percent:0,fresh:true};
    if(crossings.length){
      for(const crossing of crossings)await watch.act({...pulse,signal:'intrusion',crossing});
    }else await watch.act({...pulse,signal});
  }
  return {id,scenario,entry,policy,firstMs,alarms};
}

export function score(rows:Result[]) {
  const tp=rows.filter(r=>r.entry && r.alarms>0);
  const fp=rows.filter(r=>!r.entry && r.alarms>0).length;
  const fn=rows.filter(r=>r.entry && !r.alarms).length;
  const tn=rows.length-tp.length-fp-fn;
  const times=tp.map(r=>r.firstMs!).sort((a,b)=>a-b);
  const n=times.length;
  const median=n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null;
  return {tp:n,fp,fn,tn,precision:n+fp?n/(n+fp):null,recall:n+fn?n/(n+fn):null,
    median,p95:n?times[Math.ceil(.95*n)-1]:null};
}
