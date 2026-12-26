import { z } from 'zod';
import { readFile,rename,writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const eightHours=8*60*60*1000;
export const maxGap=15000;
const counter=z.number().int().nonnegative();
const schema=z.strictObject({
  start:counter,last:counter,polls:counter,maxGapMs:counter,gaps:counter,
  state:z.enum(['running','complete','interrupted','stopped']),
});
export type Night=z.infer<typeof schema>;
export const beginNight=(now:number):Night=>({start:now,last:now,polls:0,maxGapMs:0,gaps:0,state:'running'});

// Count only authenticated phone polls. Time on the PC alone cannot pass the check.
export function observeNight(n:Night,now:number){
  if(n.state!=='running')return;
  if(now<n.last){n.state='interrupted';return;}
  const gap=now-n.last;
  n.maxGapMs=Math.max(n.maxGapMs,gap);
  if(gap>maxGap)n.gaps++;
  n.last=now;
  n.polls++;
  if(now-n.start>=eightHours)n.state=n.gaps?'interrupted':'complete';
}

export async function nightReport(dir:string){
  const path=join(dir,'night-check.json');
  let current:Night|null=null;
  let lastWrite=0;
  let failed=false;
  let pending=Promise.resolve();
  function save(){
    if(!current)return pending;
    const contents=JSON.stringify(current);
    lastWrite=Date.now();
    pending=pending.then(async()=>{
      await writeFile(path+'.tmp',contents,{mode:0o600});
      await rename(path+'.tmp',path);
      failed=false;
    }).catch(()=>{failed=true;});
    return pending;
  }
  try{
    current=schema.parse(JSON.parse(await readFile(path,'utf8')));
    if(current.state==='running'){current.state='interrupted';await save();}
  }catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')failed=true;}
  function finish(state:'stopped'|'interrupted'){
    if(current?.state==='running'){current.state=state;return save();}
    return pending;
  }
  return {
    snapshot(){
      const now=Date.now();
      if(current?.state==='running' && now-current.start>=eightHours && now-current.last>maxGap){
        current.maxGapMs=Math.max(current.maxGapMs,now-current.last);
        current.gaps++;
        void finish('interrupted');
      }
      return {night:current?{...current}:null,saveError:failed};
    },
    start(){
      if(current?.state==='running')throw Error('A check is already running');
      current=beginNight(Date.now());
      return save();
    },
    poll(){
      if(current?.state!=='running')return;
      const now=Date.now();
      observeNight(current,now);
      if(current.state!=='running'||now-lastWrite>=30000)void save();
    },
    finish,
  };
}
