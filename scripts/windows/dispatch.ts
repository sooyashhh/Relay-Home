import {setTimeout as wait} from 'node:timers/promises';
import {watchSignals,type WatchState} from '../../packages/core/src/watch';
type Result='queued'|'retry'|'accepted'|'failed'|'cancelled';
export type DeliveryLog=(id:string,channel:string,result:Result)=>Promise<void>;

// One worker per enabled topic. Calls are serialized so a slow network never
// blocks the local watch. A receipt means only that the provider accepted it.
export function alertQueue(post:(signal:AbortSignal)=>Promise<'accepted'|'retry'|'failed'>,
  log:DeliveryLog,now=Date.now,delay=(ms:number,s:AbortSignal)=>wait(ms,undefined,{signal:s})){
  const seen=new Set<string>(),stop=new AbortController(),since=now();
  let chain=Promise.resolve();
  function observe(state:WatchState){
    for(const e of [...state.events].reverse()){
      const o=e.observation;
      if(!o||o.sourceKind!=='live'||e.source!=='laptop'||!watchSignals.some(k=>k===e.kind)||
        Date.parse(e.at)<since||now()-Date.parse(e.at)>15000||stop.signal.aborted||seen.has(o.eventId))continue;
      const id=o.eventId;
      seen.add(id);
      if(seen.size>256)seen.delete(seen.values().next().value!);
      const record=(status:Result)=>log(id,'ntfy',status).catch(()=>undefined);
      const queued=record('queued');
      chain=chain.then(async()=>{
        await queued;
        for(let attempt=0;attempt<3;attempt++){
          if(attempt)await delay(attempt===1?1500:5000,stop.signal);
          if(stop.signal.aborted||now()-Date.parse(e.at)>60000)return record('cancelled');
          const result=await post(stop.signal).catch(()=>'retry' as const);
          if(stop.signal.aborted)return record('cancelled');
          if(result==='accepted'||result==='failed')return record(result);
          await record(attempt===2?'failed':'retry');
        }
      }).catch(()=>record('cancelled'));
    }
  }
  return {observe,flush:()=>chain,close:()=>stop.abort()};
}
