import { mkdir, writeFile } from 'node:fs/promises';
import { policies, trials, evaluate, score, type Result } from './entry-evaluation';

async function run(){
  const dir='.relay-cache/entry-evaluation';
  const cases=trials();
  const rows:Result[]=[];
  const cpu=process.cpuUsage();
  const start=performance.now();
  for(const trial of cases){
    for(const policy of policies)rows.push(await evaluate(trial,policy));
  }
  const elapsed=performance.now()-start;
  const usage=process.cpuUsage(cpu);
  const profile={node:process.version,platform:process.platform,elapsedMs:elapsed,
    cpuMs:(usage.user+usage.system)/1000,peakProcessRssKiB:process.resourceUsage().maxRSS,
    replayObservationsPerSecond:cases.reduce((n,t)=>n+t.frames.length,0)*policies.length*1000/elapsed};
  const results=policies.map(policy=>({policy,...score(rows.filter(r=>r.policy===policy))}));
  const data=['source,case,scene,entry,policy,first_event_ms,event_count',
    ...rows.map(r=>['synthetic',r.id,r.scenario,r.entry,r.policy,r.firstMs,r.alarms].join(','))];
  await mkdir(dir,{recursive:true});
  await writeFile(dir+'/trials.csv',data.join('\n')+'\n');
  await writeFile(dir+'/results.json',JSON.stringify({results,profile},null,2)+'\n');
  console.log('Synthetic policy replay only. Elapsed times include watch setup. No video processing.');
  console.table(results);
  console.log(profile);
}
run().catch(error=>{console.error(error);process.exitCode=1;});
