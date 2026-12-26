import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {readFile,rename,rm,writeFile} from 'node:fs/promises';
import {protect} from './sealed';
import {alertQueue,type DeliveryLog} from './dispatch';

// Only a generic fixed message crosses this boundary. Never forward an event,
// frame, recorder address, name, device identifier or user-provided URL.
export async function internetAlerts(dir:string,log:DeliveryLog=async()=>{}){
  const file=join(dir,'notification-topic.sealed');
  let topic='',draft='',until=0,report='';
  let busy=false,unavailable=false;
  let queue=alertQueue(publish,log);
  try{
    const bytes=await readFile(file);
    const stored=(await protect(bytes,false)).toString('ascii');
    if(!/^[a-f0-9]{32}$/.test(stored))throw Error('Invalid local topic');
    topic=stored;
  }catch(e){
    if((e as NodeJS.ErrnoException).code!=='ENOENT'){
      unavailable=true;report='Cannot read saved topic. Remove it and set up again.';
    }
  }
  function state(){
    return {enabled:!!topic,unavailable,report};
  }
  async function settings(action:string){
    if(action==='status')return state();
    if(busy)throw Error('Settings busy');
    busy=true;
    try{
      if(action==='remove'){
        queue.close();topic=draft='';report='';unavailable=true;
        await rm(file,{force:true});
        unavailable=false;
      }else if(action==='create'&&!topic&&!unavailable){
        draft=randomBytes(16).toString('hex');until=Date.now()+600000;
        return {...state(),draft};
      }else if(action==='enable'&&!topic&&draft&&Date.now()<until){
        const sealed=await protect(Buffer.from(draft,'ascii'),true);
        await writeFile(file+'.tmp',sealed,{mode:0o600});
        await rename(file+'.tmp',file);
        topic=draft;draft='';queue.close();queue=alertQueue(publish,log);report='Waiting for a new camera warning';
      }else if(action==='cancel'){draft='';}
      else throw Error('Start a new setup');
      return state();
    }finally{busy=false;}
  }
  async function publish(stop:AbortSignal):Promise<'accepted'|'failed'|'retry'>{
    const target=topic;
    if(!target||stop.aborted)return 'failed';
    report='Contacting ntfy…';
    try{
      const signal=AbortSignal.any([stop,AbortSignal.timeout(8000)]);
      const res=await fetch('https://ntfy.sh/'+target,{method:'POST',redirect:'error',signal,
        headers:{'Content-Type':'text/plain; charset=utf-8','X-Cache':'no'},body:'Please check the app.'});
      await res.body?.cancel().catch(()=>undefined);
      if(res.ok){
        if(target===topic)report='Accepted by ntfy · Phone receipt unknown';
        return 'accepted';
      }
      if(target===topic)report='Delivery unconfirmed · Check internet and ntfy';
      return res.status===429||res.status>=500?'retry':'failed';
    }catch{
      if(target===topic)report='Delivery unconfirmed · Check internet and ntfy';
      return 'retry';
    }
  }
  return {settings,observe:(state:Parameters<typeof queue.observe>[0])=>{if(topic)queue.observe(state);},close:()=>queue.close()};
}
