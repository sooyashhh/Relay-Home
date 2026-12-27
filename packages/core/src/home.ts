import type {WatchState,WatchIncident} from './watch';
import type {Gate,Foot} from './gate';

export type PowerMode='ac'|'battery'|'unknown';
export type PowerEvent={mode:PowerMode;at:string;previous:PowerMode};
export type HomeFrame={ready:boolean;healthy:boolean;frameAt:number;seq:number;points:Foot[];tentative?:Foot[];limited?:boolean;
  phone?:boolean;mine?:boolean;detail?:string;zone?:import('./watch').Zone;
  gate?:Gate;bitmap?:string;fixture?:boolean;connected:boolean};
export type HomeData={
  canPublish?:boolean;
  watch:WatchState;incidents:(Omit<WatchIncident,'evidenceRefs'>&{evidenceCount:number})[];
  frame?:HomeFrame;power:{mode:PowerMode;events:PowerEvent[]};now:number;
  emergency?:{action:'silent'|'loud'|'stop';at:number;delivery:string};
};
export function powerMonitor(start:PowerEvent[]=[],hold=3000){
  let mode:PowerMode='unknown',candidate:PowerMode='unknown',since=0,last=-1;
  const events=start.slice(0,12);
  return {
    read:()=>({mode,events:events.slice()}),
    sample(next:PowerMode,at:number){
      if(at<=last)return;
      last=at;
      if(candidate!==next){candidate=next;since=at;}
      if(next===mode||at-since<hold)return;
      const event={mode:next,previous:mode,at:new Date(at).toISOString()};
      mode=next;events.unshift(event);events.splice(12);
      return event;
    },
  };
}
