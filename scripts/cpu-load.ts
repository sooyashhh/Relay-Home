// Windows-only concurrent stress. Each child keeps its own full integration
// assertions, loopback endpoint, test DB and production CPU worker.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdirSync,writeFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

const env={...process.env,RELAY_PERSON_PROVIDER:'cpu',RELAY_DIRECTIONAL_MODELS:'',RELAY_REQUIRE_M:'0'};
const folder='.relay-cache/review/cpu-'+Date.now();
mkdirSync(folder,{recursive:true});
const start=performance.now();
const now=()=>Math.round(performance.now()-start);
const events:{ms:number;name:string;line:string}[]=[];
function replay(name:string,args:string[]){
  const child=spawn(process.execPath,['--import','tsx','scripts/'+name+'-check.ts',...args],
    {env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  for(const stream of [child.stdout,child.stderr]){
    stream.setEncoding('utf8');
    stream.on('data',(line:string)=>{
      events.push({ms:now(),name,line});
      console.log(now(),name,line.trim());
    });
  }
  return new Promise<boolean>((ok,reject)=>{
    child.once('error',reject);
    child.once('close',code=>ok(code===0));
  });
}
async function run(){
  console.log(folder);
  const rtsp=replay('rtsp',['--bundled','--night','--overlap',...(process.argv.includes('--slow-worker')?['--slow-worker']:[])]);
  const phone=replay('phone',['--coverage','--tracks','--personpath']);
  let done=false;
  const result=Promise.all([rtsp,phone]).finally(()=>{done=true;});
  const samples:{ms:number;count:number;cpuSeconds:number;rssMiB:number}[]=[];
  const totals=new Map<number,number>();
  while(!done){
    const {stdout}=await promisify(execFile)('python',['scripts/cctv-resources.py',String(process.pid)],{windowsHide:true});
    const list=JSON.parse(stdout) as {ProcessId:number;WorkingSetSize:number;UserModeTime:number;KernelModeTime:number}[];
    for(const row of list)totals.set(row.ProcessId,(row.UserModeTime+row.KernelModeTime)/1e7);
    samples.push({ms:now(),count:list.length,cpuSeconds:+[...totals.values()].reduce((a,b)=>a+b,0).toFixed(2),
      rssMiB:Math.round(list.reduce((n,p)=>n+p.WorkingSetSize,0)/1048576)});
    await wait(1500);
  }
  const passed=await result;
  writeFileSync(folder+'/report.json',JSON.stringify({events,samples,passed}));
  const last=samples.at(-1)!;
  console.log('Sampled tree CPU seconds',last.cpuSeconds,'wall ms',last.ms,'peak MiB',Math.max(...samples.map(r=>r.rssMiB)));
  assert.ok(passed.every(Boolean),'A replay failed');
  const time=(label:string)=>events.find(e=>e.line.includes(label))?.ms??NaN;
  assert.ok(Math.min(time('Night 169 H.264'),time('PASS night 169 HTTPS'))>
    Math.max(time('Night preview started'),time('Night upload started'))+20000,'Missing overlapping night replays');
  console.log('PASS concurrent night monitoring');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
