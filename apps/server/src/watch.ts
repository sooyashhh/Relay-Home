import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import {isEntryMode,peopleAlerts,watchModes,watchSignals,visitorMs,type WatchEvent,type WatchReading,type WatchState} from '@relay/core';
import type { Store } from './store.js';

const derive=promisify(scrypt);
const pin=z.string().regex(/^\d{6}$/);
const command=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('arm'),mode:z.enum(watchModes),pin}),
  z.strictObject({action:z.literal('visitor'),id:z.uuid(),pin}),
  z.strictObject({action:z.literal('pulse'),id:z.uuid(),percent:z.int().min(0).max(100),
    signal:z.enum([...watchSignals,'expected','familySeen']).nullable(),observedAt:z.int().nonnegative().optional()}),
  z.strictObject({action:z.literal('disarm'),id:z.uuid(),pin}),
]);
function reject(status:number,message:string):never {
  throw Object.assign(new Error(message),{status});
}

// Independent of the simulation clock, replay, scenario selection and remote sync.
export async function createWatch(store:Pick<Store,'recordWatch'|'watchEvents'>,
  publish:(state:WatchState)=>void, time=Date.now) {
  let state:WatchState={id:null,mode:'item',alarm:null,feedLost:false,events:await store.watchEvents()};
  let last=0, retryAt=0, failures=0;
  let allowedAt=0;
  const delivered=new Set<WatchReading>();
  let secret:Buffer|undefined, salt:Buffer|undefined;
  async function record(kind:WatchEvent['kind'], percent:number, next:WatchState) {
    const event:WatchEvent={id:next.id??state.id!,at:new Date(time()).toISOString(),kind,percent,mode:next.mode,source:next.source??state.source};
    await store.recordWatch(event);
    state={...next,events:[event,...state.events].slice(0,30)};
    publish(state);
  }
  const recent=state.events[0];
  if (recent && !['disarmed','interrupted'].includes(recent.kind)) {
    state={...state,id:recent.id,mode:recent.mode,source:recent.source};
    await record('interrupted',0,{...state,id:null});
  }
  async function lost(){
    if(state.id&&!state.feedLost)
      await record('lost',0,{...state,feedLost:true,allowUntil:0,alarm:state.alarm??'lost'});
  }
  async function check(){
    if(state.id && time()-last>=6500) await lost();
    if(state.allowUntil&&(time()>=state.allowUntil||time()<allowedAt)){
      state={...state,allowUntil:0};publish(state);
    }
  }
  return {
    read:()=>state,
    check,
    async act(payload:unknown,source:'laptop'|'phone'='laptop',background=false){
      const parsed=command.safeParse(payload);
      if (!parsed.success) reject(400,'Invalid watch request');
      const c=parsed.data;
      if(c.action==='arm'){
        if(state.id) reject(409,'Another watch is already active');
        salt=randomBytes(16);
        secret=await derive(c.pin,salt,32) as Buffer;
        retryAt=failures=0;
        delivered.clear();allowedAt=0;
        await record('armed',0,{...state,id:randomUUID(),source,background,mode:c.mode,alarm:null,feedLost:false,allowUntil:0});
        last=time();
      } else {
        if (!state.id||c.id!==state.id) reject(409,'Watch session changed');
        if(source!==state.source && (c.action==='pulse'||source==='phone'))
          reject(403,'This camera does not own the watch');
        if (c.action==='disarm'||c.action==='visitor'){
          // A delayed timer must not let a disarm erase an overdue feed fault.
          await check();
          if (time()<retryAt) reject(429,'Wait 30 seconds before retrying');
          if (!salt||!secret||!timingSafeEqual(await derive(c.pin,salt,32) as Buffer,secret)){
            if (++failures>=5){retryAt=time()+30000;failures=0;}
            reject(403,'Incorrect watch PIN');
          }
          failures=retryAt=0;
          if(c.action==='visitor'){
            if(source!=='laptop'||state.source!=='laptop'||state.mode!=='door'||state.alarm||
              state.feedLost||time()-last>2500||state.allowUntil||delivered.has('doorPass')||delivered.has('expected'))
              reject(409,'Only an uninterrupted laptop door watch can allow one visitor before a crossing.');
            allowedAt=time();
            state={...state,allowUntil:allowedAt+visitorMs};publish(state);
            return state;
          }
          await record('disarmed',0,{...state,id:null,source:undefined,background:false,alarm:null,feedLost:false,allowUntil:0});
          secret=undefined;
          salt=undefined;
        } else {
          if(state.background&&!background)reject(403,'Use the active background sensor');
          const signal=c.signal;
          const people=signal==='familySeen'||peopleAlerts.some(kind=>kind===signal);
          if(signal&&!people&&signal!=='lost'&&signal!=='obscured'){
            const compatible=signal==='movement'?state.mode==='motion':signal==='changed'?state.mode==='item':
              signal==='expected'?source==='phone'&&state.mode==='door':
              signal==='doorPass'||signal==='doorChange'?state.mode==='door':
              signal==='windowPass'||signal==='windowChange'?state.mode==='window':isEntryMode(state.mode);
            if(!compatible)reject(400,'Sensor does not match the armed mode');
          }
          if(c.signal==='lost'||time()-last>=6500) await lost();
          if(signal&&signal!=='lost'&&!delivered.has(signal)){
            // Phone-only approval is made at the active sensor using its disarm PIN.
            // A desktop approval is checked here, including for a tray-owned stream.
            const allowed=signal==='doorPass'&&source==='laptop'&&!state.alarm&&!state.feedLost&&
              !!state.allowUntil&&c.observedAt!==undefined&&c.observedAt>=allowedAt&&
              c.observedAt<=time()&&time()<state.allowUntil;
            const kind=allowed?'expected':signal;
            if(kind==='familySeen'){
              await record(kind,0,state);
            }else if(kind==='expected'){
              await record('expected',c.percent,{...state,allowUntil:0});
            }else if(!state.alarm||people||isEntryMode(state.mode)||peopleAlerts.some(k=>k===state.alarm)){
              await record(kind,c.percent,{...state,alarm:kind,allowUntil:0});
            }
            delivered.add(signal);delivered.add(kind);
          }
          last=time();
        }
      }
      return state;
    },
  };
}
