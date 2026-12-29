// Development only. Each channel owns its own replay hub, Mongo database,
// real decoder and production vision worker. Never contact a user camera.
import {spawn,execFile,execFileSync,type ChildProcess} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer,connect,type Socket} from 'node:net';
import {join,resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {testService} from './test-service';
import {localVision} from './windows/vision';
import {networkCamera} from './windows/rtsp';
import type {WorkerRequest as VisionRequest} from './windows/vision';

const source=resolve('.relay-cache/crowd'),fixture=resolve('.relay-cache/rtsp27');
const runId=process.argv.find(arg=>arg.startsWith('--run-id='))?.slice(9)??String(Date.now());
assert.match(runId,/^\d{13}$/);
const dir=join(source,'run-'+runId),worker=join(dir,'vision.cjs');
const decoder=join(source,'tools/decoder/ffmpeg.exe');
const grenoble=process.argv.includes('--grenoble-only');
const concurrent=process.argv.includes('--concurrent');
if(concurrent)assert.ok(!grenoble&&!process.argv.includes('--public')&&
  process.env.RELAY_CCTV_REQUIRE_DML==='1'&&process.env.RELAY_REQUIRE_M==='1');
const seconds=grenoble?65:Number(process.env.RELAY_CCTV_SECONDS??180);
assert.ok(Number.isInteger(seconds)&&seconds>=60&&seconds<=86400);
mkdirSync(source,{recursive:true});
mkdirSync(dir);
process.env.RELAY_HOME_DATA=dir;
const started=Date.now(),elapsed=()=>Date.now()-started;
const log:object[]=[],children=new Set<ChildProcess>();
const summaries:string[]=[];
const report={started:new Date(started).toISOString(),seconds,physical:false,mode:'isolated replay',log};
function record(event:string,data:object={}){
  const row={ms:elapsed(),event,...data};log.push(row);
  writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2));
  if(event!=='progress'&&event!=='resource'&&event!=='concurrent end'&&event!=='start')
    summaries.push('- '+(elapsed()/1000).toFixed(1)+' s · '+event+' '+JSON.stringify(data));
  if(grenoble&&(event==='passed'||event==='failed')){
    writeFileSync(join(dir,'report.md'),['# Grenoble RTSP regression',report.started,'',
      'Two looped H.264 recordings through isolated replay hubs. Alert counts are transport checks only.',
      ...summaries,''].join('\n'));
  }else if(event==='passed'||event==='failed'){
    const mean=(n:number[])=>n.length?(n.reduce((a,b)=>a+b,0)/n.length).toFixed(2):'unavailable';
    writeFileSync(join(dir,'report.md'),[
      '# Relay Home CCTV test',report.started,'',
      'Local checks '+event+'. See separate public endpoint outcomes below. Physical cameras and notification delivery were not tested.',
      'Two isolated replay hubs. Video goes through the Windows decoder, person detector, tracker and replay store. Each channel reports CPU and DirectML sample counts. No external alert recipients.',
      '','## Concurrent monitoring','',
      'Configured '+seconds+' s. The H.265 stream receives 450 ms of extra one-way delay and one planned publisher shutdown.',
      'Mean sampled decoder FPS including interruption · '+fps.map(mean).join(' / '),
      'Process tree peak working set · '+(memory.length?Math.max(...memory)+' MiB':'unavailable'),
      'CPU in core equivalents, stable process intervals only · '+mean(cpuRates),
      'Includes the harness, publishers, MediaMTX and child processes. Excludes system MongoDB. See report.json for timestamps.',
      'Inference times are worker round trips. Replayed loops can generate repeated entries. Alert counts are not labelled accuracy.',
      '','## Timeline','',...summaries,''].join('\n'));
  }
  console.log(JSON.stringify(row));
}
const port=grenoble?18578:18568;
const address=(name:string,p=port)=>'rtsp://127.0.0.1:'+p+'/'+name;
function launch(file:string,args:string[]){
  const proc=spawn(file,args,{windowsHide:true,cwd:dir,stdio:['ignore','ignore','pipe']});
  children.add(proc);
  proc.once('close',()=>children.delete(proc));
  let error='';
  proc.stderr.on('data',b=>{error=(error+b).slice(-1500);});
  proc.on('error',e=>{error=e.message;});
  return {proc,error:()=>error};
}
async function until(check:()=>Promise<boolean>,timeout:number,why:string){
  const end=Date.now()+timeout;
  do{if(await check())return;await wait(250);}while(Date.now()<end);
  throw Error('Timed out waiting for '+why);
}
const publish=(name:string,input:string)=>launch('ffmpeg',['-nostdin','-v','error','-stream_loop','-1','-re','-i',
  join(source,input+'.mp4'),'-an','-c:v','copy','-f','rtsp','-rtsp_transport','tcp',address(name)]);
const gate={a:{x:.5,y:0},b:{x:.5,y:1},area:[{x:.5,y:0},{x:1,y:0},{x:1,y:1},{x:.5,y:1}]};
const quantile=(a:number[],p:number)=>[...a].sort((x,y)=>x-y)[Math.ceil(p*a.length)-1]??null;

async function hub(channel:string){
  const host=await testService(1000,0,undefined,undefined,'replay');
  const vision=localVision(worker);
  let lastAnalysis:ReturnType<typeof vision.inspect>|undefined;
  const backends={cpu:0,dml:0,directionalM:0};
  let tones=0,checks=0,groups=0,loiter=0,maxPeople=0,failures=0;
  const times:number[]=[];
  const camera=networkCamera(host.radio,{async inspect(req:VisionRequest){
    const start=performance.now();
    lastAnalysis=vision.inspect(req);
    const reply=await lastAnalysis;
    if(reply.personBackend)backends[reply.personBackend]++;
    if(reply.directionalBodies)backends.directionalM++;
    const durationMs=Math.round(performance.now()-start);
    times.push(durationMs);
    if(!reply.bodies||durationMs>1200)record('worker delay or failure',{
      channel,check:checks+1,durationMs,analysis:!!reply.bodies,preview:req.session.startsWith('preview-')});
    if(!reply.bodies)failures++;
    const n=reply.bodies?.length??0;
    checks++;if(n>=2)groups++;maxPeople=Math.max(maxPeople,n);
    if(reply.extra?.includes('loitering'))loiter++;
    return reply;
  }},()=>tones++,true,undefined,decoder);
  let token='';
  const api=async(route:string,body?:object)=>{
    const res=await fetch(host.url+'/api/'+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,
      'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(5000)});
    if(!res.ok)throw Error(channel+' '+route+' HTTP '+res.status);
    return res.json();
  };
  token=(await api('pair',{role:'examiner',code:host.code('examiner')})).token;
  const send=(data:object)=>api('watch/camera',data);
  const read=()=>send({action:'read',after:0});
  const state=()=>host.radio.read();
  const pin='627914';
  let id='',armMs=0;
  // Both API histories intentionally expose only 30 recent records. Collect
  // their opaque IDs as we go so long runs retain early loss and recovery.
  const history=new Map<string,{kind:string;afterArmMs:number}>();
  const linked=new Set<string>();
  async function sample(){
    if(!id)return;
    let changed=false;
    for(const e of [...state().events].reverse()){
      if(e.id!==id)continue;
      assert.equal(e.observation?.sourceKind,'replay');
      const key=e.observation!.eventId;
      if(!history.has(key)){
        history.set(key,{kind:e.kind,afterArmMs:Date.parse(e.at)-armMs});
        changed=true;
      }
    }
    if(changed)for(const incident of await api('watch/incidents')){
      for(const key of incident.relatedEventIds)linked.add(key);
    }
  }
  return {state,read,
    sample,
    stats:()=>({channel,checks,backends:{...backends},groups,maxPeople,loiter,failures,tones,p50ms:quantile(times,.5),p95ms:quantile(times,.95),
      events:Array.from(history.values())}),
    async start(url:string,arm=true){
      const start=elapsed();
      await send({action:'connect',address:url,channel:1});
      await until(async()=>!!(await read()).healthy,20000,channel+' first analysis');
      if(arm){armMs=Date.now();id=(await send({action:'arm',pin,gate,sound:true})).id;}
      record('ready',{channel,arm,firstAnalysisMs:elapsed()-start});
    },
    async close(){
      try{
        if(id&&state().id===id)await api('watch',{action:'disarm',id,pin});
        else if(!state().id)await send({action:'stop'});
      }finally{
        // Stop accepting frames, then let the worker finish its last sample.
        // Killing it before the reply creates a phantom failure after reporting.
        camera.close();
        try{await lastAnalysis;}
        finally{vision.close();await host.close();}
      }
    },
    async verify(){
      await sample();
      const intrusions=Array.from(history).filter(([,e])=>e.kind==='intrusion');
      for(const [key] of intrusions)assert.ok(linked.has(key));
      record('incidents',{channel,linkedEventIds:linked.size,linkedEntries:intrusions.length});
      return intrusions.length;
    }};
}
type Hub=Awaited<ReturnType<typeof hub>>;
const active=new Set<Hub>();
async function open(name:string){const h=await hub(name);active.add(h);return h;}
async function finish(h:Hub){
  try{await h.close();}finally{active.delete(h);}
  const stats=h.stats();
  record('channel',stats);
  assert.ok(stats.checks>0);
  assert.equal(stats.failures,0);
  assert.equal(stats.backends.cpu+stats.backends.dml,stats.checks);
  if(process.env.RELAY_CCTV_REQUIRE_DML==='1')assert.equal(stats.backends.dml,stats.checks);
  if(process.env.RELAY_REQUIRE_M==='1')assert.equal(stats.backends.directionalM,stats.checks);
}

// Delay complete server->client TCP chunks in order, including RTSP control.
// Pause the upstream socket when the downstream write buffer fills.
const sockets=new Set<Socket>();
let delay=0;
const proxy=createServer(client=>{
  const server=connect(port,'127.0.0.1');
  for(const socket of [server,client]){
    sockets.add(socket);
    socket.on('error',()=>socket.destroy());
    socket.on('close',()=>{sockets.delete(socket);client.destroy();server.destroy();});
  }
  client.pipe(server);
  let due=0;
  server.on('data',chunk=>{
    due=Math.max(due,Date.now()+delay);
    setTimeout(()=>{
      if(!client.destroyed&&!client.write(chunk)){server.pause();client.once('drain',()=>server.resume());}
    },Math.max(0,due-Date.now()));
  });
});
// Test-only competing work. Count encoded frames and process CPU time,
// independently of the detector. Null output never writes a copy of video.
let load:ChildProcess|undefined,encoded=0;
async function startEncoder(){
  const {proc}=launch('ffmpeg',['-nostdin','-nostats','-loglevel','error','-stats_period','1','-progress','pipe:2',
    '-stream_loop','-1','-threads','1','-i',join(source,'night.mp4'),'-an','-threads','4',
    '-c:v','libx264','-preset','veryfast','-f','null','-']);
  load=proc;
  let partial='';
  proc.stderr.on('data',b=>{
    const lines=(partial+b.toString()).split('\n');
    partial=lines.pop()!.slice(-100);
    for(const line of lines)if(/^frame=\d+\s*$/.test(line))encoded=Number(line.slice(6));
  });
  await until(async()=>encoded>0,12000,'background encoder');
  record('encoder ready',{frames:encoded});
}
const memory:number[]=[],cpuRates:number[]=[],fps:number[][]=[[],[]];
let lastCpu:{cpu:number;at:number;ids:string}|undefined;
async function resources(){
  // Toolhelp enumerates parent links without blocking the event collector on
  // a system-wide WMI query. Fail the run if a required sample is missing.
  const {stdout}=await promisify(execFile)('python',['scripts/cctv-resources.py',String(process.pid)],
    {windowsHide:true,timeout:15000});
  const list=JSON.parse(stdout) as {ProcessId:number;WorkingSetSize:number;UserModeTime:number;KernelModeTime:number}[];
  assert.ok(list.some(p=>p.ProcessId===process.pid&&p.WorkingSetSize>0));
  assert.ok(list.length>=3,'Expected decoder and worker processes in the resource sample');
  const bytes=list.reduce((n,p)=>n+Number(p.WorkingSetSize),0);
  const cpu=list.reduce((n,p)=>n+Number(p.UserModeTime)+Number(p.KernelModeTime),0);
  const at=elapsed(),ids=list.map(p=>p.ProcessId).sort().join(',');
  const cores=lastCpu&&ids===lastCpu.ids?(cpu-lastCpu.cpu)/10000/(at-lastCpu.at):null;
  if(cores!==null)cpuRates.push(cores);
  lastCpu={cpu,ids,at};
  const rssMiB=Math.round(bytes/1048576);memory.push(rssMiB);
  const job=load&&list.find(p=>p.ProcessId===load?.pid);
  if(concurrent)assert.ok(job&&load?.exitCode===null&&encoded>0,'Missing background encoder');
  const encoder=job?{frames:encoded,cpuMs:(Number(job.UserModeTime)+Number(job.KernelModeTime))/10000}:undefined;
  record('resource',{processes:list.length,rssMiB,cores,liveProcessCpuSeconds:Math.round(cpu/1e5)/100,encoder});
}
const external=[
  ['Wowza','rtsp://9627b0bf2a7b.entrypoint.cloud.wowza.com:1935/app-p5260J38/66abe4b9_stream1'],
  ['Enrico developer pattern','rtsp://rtsp.enrico.wtf/example']
];
async function publicCheck(){
  for(const [label,url] of external){
    const h=await open(label);
    const relay=launch('ffmpeg',['-nostdin','-v','error','-allowed_media_types','video','-rtsp_transport','tcp',
      '-timeout','6000000','-i',url,'-an','-map','0:v:0','-c:v','copy','-f','rtsp','-rtsp_transport','tcp',address('public')]);
    try{
      await wait(2000);
      if(relay.proc.exitCode!==null)throw Error('Publisher exited');
      await h.start(address('public'),false);
      record('public decoded',{label});
    }catch{
      const status=relay.error().match(/(?:403 Forbidden|401 Unauthorized|404 Not Found|Connection refused|timed out|failed to resolve)/i);
      record('public unavailable',{label,reason:status?.[0]??'No confirmed frame'});
    }finally{relay.proc.kill();await finish(h);}
  }
}
// A separate transport regression, not a second accuracy estimate. Publishers
// loop long enough for each armed watch to see at least one complete period.
async function lobbyRegression(){
  const pins=readFileSync('evidence/entry/review-inputs.sha256','utf8').split(/\r?\n/);
  const cameras=[];
  for(const [channel,clip] of [['entrance','Browse2'],['dim','LeftBag']]){
    const input=resolve('.relay-cache/review',clip+'.mpg');
    const hash=createHash('sha256').update(readFileSync(input)).digest('hex');
    assert.ok(pins.includes(hash+'  '+clip+'.mpg'));
    const h=await open(clip);
    const pub=launch('ffmpeg',['-nostdin','-v','error','-stream_loop','-1','-re','-i',input,
      '-an','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-g','25','-bf','0',
      '-f','rtsp','-rtsp_transport','tcp',address(channel)]);
    cameras.push({h,clip,channel,pub});
  }
  await wait(1500);
  await Promise.all(cameras.map(({h,channel})=>h.start(address(channel))));
  const start=elapsed();
  while(elapsed()-start<seconds*1000){
    for(const {h,pub} of cameras){
      assert.equal(pub.proc.exitCode,null,'Grenoble publisher stopped');
      await h.sample();
    }
    await wait(250);
  }
  for(const {h,clip,pub} of cameras){
    const n=await h.verify();
    assert.ok((await h.read()).healthy);
    assert.equal(h.stats().failures,0);
    assert.equal(h.stats().events.filter(e=>e.kind==='lost').length,0);
    record('Grenoble replay',{clip,linked:n,elapsedMs:elapsed()-start});
    if(process.env.RELAY_REQUIRE_M==='1')assert.ok(n>0,'No linked Grenoble alert for '+clip);
    await finish(h);
    pub.proc.kill();
  }
  record('passed');
}

async function run(){
  record('start',{dir,workload:concurrent?'h264-4':undefined,alignedPreview:true,decoder:'bundled',streams:'independent replay hubs',public:process.argv.includes('--public')});
  if(!grenoble)for(const name of ['entrance','dim','night','presence']){
    const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,bit_rate,duration',
      '-of','json',join(source,name+'.mp4')],{encoding:'utf8',windowsHide:true})).streams[0];
    assert.equal(meta.codec_name,name==='dim'?'hevc':'h264');
    record('fixture',{name,...meta});
  }
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',target:'node22',
    format:'cjs',external:['onnxruntime-node'],outfile:worker});
  writeFileSync(join(dir,'camera.yml'),['rtspAddress: 127.0.0.1:'+port,'rtspTransports: [tcp]','rtmp: false',
    'srt: false','hls: false','webrtc: false','moq: false','paths:','  entrance:','  dim:','  night:','  presence:','  public:',''].join('\n'));
  proxy.listen(port+1,'127.0.0.1');await once(proxy,'listening');
  const server=launch(join(fixture,'mediamtx.exe'),['camera.yml']);
  await wait(1200);
  assert.equal(server.proc.exitCode,null,'MediaMTX failed to start');
  if(grenoble)return lobbyRegression();
  if(process.argv.includes('--public'))await publicCheck();
  const a=await open('entrance'),b=await open('dim');
  const day=publish('entrance','entrance');
  let dim=publish('dim','dim');
  await wait(1200);
  await Promise.all([a.start(address('entrance')),b.start(address('dim',port+1))]);
  if(concurrent)await startEncoder();
  const start=elapsed();
  let prev=start,previous=[0,0],nextStats=0,cut=0,restart=0,restored=0;
  while(elapsed()-start<seconds*1000){
    const t=elapsed()-start;
    await Promise.all([a.sample(),b.sample()]);
    if(t>=4000&&t<11500)delay=450;
    else delay=0;
    if(t>=17000&&!cut){cut=elapsed();dim.proc.kill();record('drop',{channel:'dim'});}
    if(cut&&!restart&&b.state().feedLost&&elapsed()-cut>5000){
      record('loss confirmed',{withinMs:elapsed()-cut});
      dim=publish('dim','dim');restart=elapsed();
    }
    if(restart&&!restored&&!b.state().feedLost){
      restored=elapsed();record('automatic recovery',{afterRestartMs:restored-restart});
    }
    if(t>=nextStats){
      nextStats=t+10000;
      const frames=await Promise.all([a.read(),b.read()]);
      const now=elapsed();
      frames.forEach((f,i)=>{if(previous[i])fps[i].push(1000*(f.decodedSeq-previous[i])/(now-prev));});
      record('progress',{channels:frames.map((f,i)=>({seq:f.decodedSeq,analyzed:f.analyzed,
        decodedFps:previous[i]?Math.round(10000*(f.decodedSeq-previous[i])/(now-prev))/10:null,
        previewSeq:f.seq,waitMs:f.waitMs,fresh:f.healthy,ageMs:f.frameAt?Date.now()-f.frameAt:null})),delayMs:delay});
      previous=frames.map(f=>f.decodedSeq);prev=now;
      await resources();
    }
    await wait(250);
  }
  record('concurrent end',{durationMs:elapsed()-start,restored,day:a.stats(),dim:b.stats()});
  if(concurrent){
    assert.ok(load&&load.exitCode===null&&load.signalCode===null,'Encoder interrupted');
    record('encoder end',{frames:encoded});
    load.kill();
  }
  assert.ok(restored&&a.stats().maxPeople>=2&&a.stats().tones>0);
  assert.equal(a.stats().failures+b.stats().failures,0);
  assert.ok((await a.read()).healthy&&(await b.read()).healthy);
  assert.equal(a.stats().events.filter(e=>e.kind==='lost').length,0);
  for(const kind of ['lost','recovered'])assert.equal(b.stats().events.filter(e=>e.kind===kind).length,1);
  assert.ok(await a.verify()>0);await b.verify();
  await finish(a);await finish(b);day.proc.kill();dim.proc.kill();
  for(const name of ['presence','night']){
    const h=await open(name),p=publish(name,name);await wait(1100);
    await h.start(address(name),name==='presence');
    if(name==='presence'){
      await until(async()=>h.stats().loiter>0,35000,'worker loitering');
      assert.equal(h.state().alarm,null,'Directional watch must suppress presence');
      record('loitering observed, directional alarm suppressed');
    }else await wait(12000);
    await h.sample();await finish(h);p.proc.kill();
  }
  record('passed');
}
run().catch(e=>{record('failed',{reason:String(e)});process.exitCode=1;}).finally(async()=>{
  for(const h of active)await h.close().catch(()=>{process.exitCode=1;});
  for(const socket of sockets)socket.destroy();
  proxy.close();
  for(const child of children)child.kill();
});
