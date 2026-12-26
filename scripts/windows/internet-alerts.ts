import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {readFile,rename,rm,writeFile} from 'node:fs/promises';
import {protect} from './sealed';
import {watchSignals,type WatchState} from '../../packages/core/src/watch';

// Only a generic fixed message crosses this boundary. Never forward an event,
// frame, recorder address, name, device identifier or user-provided URL.
export async function internetAlerts(dir:string){
  const file=join(dir,'notification-topic.sealed');
  let topic='',draft='',until=0,report='',last=-Infinity,since=Date.now();
  let busy=false,unavailable=false,active:AbortController|undefined;
  const seen=new Set<string>();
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
        active?.abort();topic=draft='';report='';unavailable=true;
        await rm(file,{force:true});
        unavailable=false;
      }else if(action==='create'&&!topic&&!unavailable){
        draft=randomBytes(16).toString('hex');until=Date.now()+600000;
        return {...state(),draft};
      }else if(action==='enable'&&!topic&&draft&&Date.now()<until){
        const sealed=await protect(Buffer.from(draft,'ascii'),true);
        await writeFile(file+'.tmp',sealed,{mode:0o600});
        await rename(file+'.tmp',file);
        topic=draft;draft='';since=Date.now();last=-Infinity;report='Waiting for a new camera warning';
      }else if(action==='cancel'){draft='';}
      else throw Error('Start a new setup');
      return state();
    }finally{busy=false;}
  }
  async function publish(){
    if(!topic||busy||active||performance.now()-last<30000)return;
    const controller=new AbortController();
    active=controller;last=performance.now();report='Contacting ntfy…';
    const timeout=setTimeout(()=>controller.abort(),8000);
    const target=topic;
    try{
      const res=await fetch('https://ntfy.sh/'+target,{method:'POST',redirect:'error',signal:controller.signal,
        headers:{'Content-Type':'text/plain; charset=utf-8','X-Cache':'no'},body:'Please check the app.'});
      if(!res.ok)throw Error('Not accepted');
      await res.body?.cancel();
      if(target===topic)report='Accepted by ntfy · Phone receipt unknown';
    }catch{if(target===topic)report='Delivery unconfirmed · Check internet and ntfy';}
    finally{clearTimeout(timeout);if(active===controller)active=undefined;}
  }
  function observe(watch:WatchState){
    if(!topic)return;
    let notify=false;
    for(const e of watch.events){
      if(e.source!=='laptop'||!watchSignals.some(k=>k===e.kind)||Date.parse(e.at)<=since)continue;
      if(e.observation&&e.observation.sourceKind!=='live')continue;
      const key=e.observation?.eventId??e.id+'/'+e.kind;
      if(seen.has(key))continue;
      if(seen.size>=256){
        const recent=new Set(watch.events.map(item=>item.observation?.eventId??item.id+'/'+item.kind));
        for(const old of seen)if(!recent.has(old))seen.delete(old);
      }
      seen.add(key);
      if(Date.now()-Date.parse(e.at)<15000)notify=true;
    }
    if(notify)void publish();
  }
  return {settings,observe,close:()=>active?.abort()};
}
