import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import {isEntryMode,peopleAlerts,watchModes,watchSignals,visitorMs,type WatchEvent,type WatchReading,type WatchState} from '@relay/core';
import type { Store } from './store.js';
import {decide,presenceOnly,type Crossing,type Observation,type WatchIncident} from '@relay/core';

const derive=promisify(scrypt);
const pin=z.string().regex(/^\d{6}$/);
const command=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('arm'),mode:z.enum(watchModes),pin,directional:z.boolean().optional(),
    input:z.enum(['device','rtsp','window','wifi']).optional()}),
  z.strictObject({action:z.literal('visitor'),id:z.uuid(),pin}),
  z.strictObject({action:z.literal('pulse'),id:z.uuid(),percent:z.int().min(0).max(100),
    fresh:z.boolean().optional(),crossing:z.strictObject({trackId:z.int().positive(),ordinal:z.int().positive(),
      confidence:z.number().min(.5).max(1)}).optional(),
    signal:z.enum([...watchSignals,'expected','familySeen']).nullable(),observedAt:z.int().nonnegative().optional()}),
  z.strictObject({action:z.literal('disarm'),id:z.uuid(),pin}),
]);
function reject(status:number,message:string):never {
  throw Object.assign(new Error(message),{status});
}

// Independent of the simulation clock, replay, scenario selection and remote sync.
export async function createWatch(store:Pick<Store,'recordWatch'|'watchEvents'> & Partial<Pick<Store,'ackWatch'>>,
  publish:(state:WatchState)=>void, time=Date.now,sourceKind:Observation['sourceKind']='live',correlationMs=30000) {
  let state:WatchState={id:null,mode:'item',alarm:null,feedLost:false,events:await store.watchEvents(),response:{phase:'disarmed'}};
  let last=0, retryAt=0, failures=0;
  let allowedAt=0;
  const delivered=new Set<WatchReading>();
  let secret:Buffer|undefined, salt:Buffer|undefined;
  const crossings=new Set<string>();
  let healthySince:number|undefined;
  async function record(kind:WatchEvent['kind'], percent:number, next:WatchState,crossing?:Crossing) {
    const event:WatchEvent={id:next.id??state.id!,at:new Date(time()).toISOString(),kind,percent,mode:next.mode,source:next.source??state.source};
    const eventId=randomUUID();
    const fault=kind==='lost'||kind==='interrupted'||kind==='visionLost';
    event.observation={version:1,eventId,watchId:event.id,timestamp:event.at,type:kind,sourceKind,
      sourceId:event.source==='phone'?'phone':'laptop-'+(next.input??state.input??'device'),
      health:kind==='disarmed'?'inactive':next.feedLost||kind==='interrupted'?'interrupted':
        kind==='visionLost'||kind==='obscured'?'degraded':'available',
      reasonCodes:crossing?['tracked_outside','line_crossed_inward','confirmed_inside']:[kind],
      ...(crossing?{trackId:crossing.trackId,zoneId:'gate',direction:'inward',confidence:crossing.confidence}:{}),
    };
    const incident:WatchIncident|undefined=fault||watchSignals.some(k=>k===kind)?{
      incidentId:eventId,relatedEventIds:[eventId],severity:fault?'fault':kind==='intrusion'?'high':'review',
      watchId:event.id,kind,createdAt:event.at,sourceKind,reasons:event.observation.reasonCodes,
      evidenceRefs:[],deliveryAttempts:[],acknowledgedAt:null,
    }:undefined;
    if(incident&&['lost','obscured','visionLost','sceneShift'].includes(kind)){
      const entry=state.events.find(e=>e.kind==='intrusion'&&e.id===event.id&&
        e.observation?.sourceId===event.observation!.sourceId&&e.observation?.sourceKind===sourceKind);
      const elapsed=entry?time()-Date.parse(entry.at):-1;
      if(entry?.observation&&elapsed>=0&&elapsed<=correlationMs){
        incident.relatedIncidentId=entry.observation.eventId;
        incident.relatedEventIds.unshift(entry.observation.eventId);
        event.observation.reasonCodes.push('visibility_after_entry');
      }
    }
    await store.recordWatch(event,incident);
    state={...next,response:decide(state.response,kind,incident),events:[event,...state.events].slice(0,30)};
    publish(state);
  }
  const recent=state.events[0];
  if (recent && !['disarmed','interrupted'].includes(recent.kind)) {
    state={...state,id:recent.id,mode:recent.mode,source:recent.source};
    await record('interrupted',0,{...state,id:null});
  }
  async function lost(){
    healthySince=undefined;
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
    async acknowledge(id:string){
      if(!z.uuid().safeParse(id).success||!await store.ackWatch?.(id,new Date(time()).toISOString()))
        reject(404,'Incident not found');
      if(state.response?.incidentId===id){
        state={...state,response:{...state.response,phase:'acknowledged'}};
        publish(state);
      }
    },
    check,
    async act(payload:unknown,source:'laptop'|'phone'='laptop',background=false){
      const parsed=command.safeParse(payload);
      if (!parsed.success) reject(400,'Invalid watch request');
      const c=parsed.data;
      if(c.action==='arm'){
        if(state.id) reject(409,'Another watch is already active');
        if(c.directional&&(source!=='laptop'||c.mode!=='motion'))reject(400,'Use an entrance camera on the hub');
        if(c.input==='wifi'&&(!background||source!=='laptop'))reject(400,'Use the paired Wi-Fi camera');
        if(c.input==='rtsp'&&(!background||!c.directional))reject(400,'Use hub setup for a network camera');
        salt=randomBytes(16);
        secret=await derive(c.pin,salt,32) as Buffer;
        retryAt=failures=0;
        delivered.clear();allowedAt=0;
        crossings.clear();healthySince=undefined;
        await record('armed',0,{...state,id:randomUUID(),source,background,mode:c.mode,alarm:null,feedLost:false,allowUntil:0,
          directional:!!c.directional,input:c.input??'device'});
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
          await record('disarmed',0,{...state,id:null,source:undefined,input:undefined,directional:false,background:false,alarm:null,feedLost:false,allowUntil:0});
          secret=undefined;
          salt=undefined;
        } else {
          if(state.background&&!background)reject(403,'Use the active background sensor');
          if((c.signal==='intrusion')!==!!c.crossing||c.crossing&&!state.directional)reject(400,'Invalid gate crossing');
          const signal=state.directional&&c.signal&&presenceOnly(c.signal)?null:c.signal;
          const people=signal==='familySeen'||peopleAlerts.some(kind=>kind===signal);
          if(signal&&!people&&signal!=='lost'&&signal!=='obscured'&&signal!=='intrusion'){
            const compatible=signal==='movement'?state.mode==='motion':signal==='changed'?state.mode==='item':
              signal==='expected'?source==='phone'&&state.mode==='door':
              signal==='doorPass'||signal==='doorChange'?state.mode==='door':
              signal==='windowPass'||signal==='windowChange'?state.mode==='window':isEntryMode(state.mode);
            if(!compatible)reject(400,'Sensor does not match the armed mode');
          }
          if(c.signal==='lost'||time()-last>=6500) await lost();
          if(state.feedLost&&signal!=='lost'&&c.fresh){
            healthySince??=time();
            if(time()-healthySince>=500){
              await record('recovered',0,{...state,feedLost:false,alarm:state.alarm==='lost'?null:state.alarm});
              healthySince=undefined;
            }
          }else healthySince=undefined;
          if(c.crossing){
            const key=c.crossing.trackId+'/'+c.crossing.ordinal;
            if(!crossings.has(key)){
              await record('intrusion',0,{...state,alarm:'intrusion'},c.crossing);
              crossings.add(key);
            }
          }else if(signal&&signal!=='lost'&&!delivered.has(signal)){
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
            }else if(!state.alarm||people||isEntryMode(state.mode)||peopleAlerts.some(k=>k===state.alarm)||state.directional){
              await record(kind,c.percent,{...state,alarm:state.alarm==='intrusion'?'intrusion':kind,allowUntil:0});
            }
            delivered.add(signal);delivered.add(kind);
          }
          if(state.response?.phase==='recovery'&&c.fresh&&!signal&&state.events[0].kind==='recovered'&&
            time()-Date.parse(state.events[0].at)>=2500){
            state={...state,response:{phase:'armed'}};publish(state);
          }
          last=time();
        }
      }
      return state;
    },
  };
}
