import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
import {resolve,join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {expect} from '@playwright/test';
import {testService} from './test-service';
import {networkCamera} from './windows/rtsp';
import {localVision} from './windows/vision';
import {defaultGate} from '@relay/core';

const cwd=resolve('.relay-cache/rtsp27'),worker=join(cwd,'vision.cjs');
const address='rtsp://127.0.0.1:18558/fixture';
const opts={windowsHide:true,cwd,stdio:'ignore' as const};
const publish=()=>spawn('ffmpeg',['-loglevel','error','-re','-loop','1','-i','person.png',
  '-c:v','libx264','-preset','ultrafast','-tune','zerolatency','-g','8',
  '-f','rtsp','-rtsp_transport','tcp',address],opts);
async function run(){
  process.env.RELAY_HOME_DATA=cwd;
  await writeFile(join(cwd,'fixture.yml'),[
    'rtspAddress: 127.0.0.1:18558','rtspTransports: [tcp]','rtmp: false','srt: false',
    'hls: false','webrtc: false','moq: false','paths:','  fixture:','',
  ].join('\n'));
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',
    target:'node22',format:'cjs',external:['onnxruntime-node'],outfile:worker});
  const host=await testService(1000,0,undefined,undefined,'replay');
  const engine=localVision(worker);
  let tones=0;
  const camera=networkCamera(host.radio,engine,()=>{tones++;},true);
  const server=spawn(join(cwd,'mediamtx.exe'),['fixture.yml'],opts);
  server.on('error',()=>console.error('Run scripts/rtsp-fixture.ps1 first'));
  let publisher:ReturnType<typeof publish>|undefined;
  try{
    const request=(route:string,token:string,body?:object)=>fetch(host.url+'/api/'+route,{
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body)});
    const pair=async(role:'viewer'|'examiner')=>(await (await request('pair','',{role,code:host.code(role)})).json()).token;
    const token=await pair('examiner');
    const send=async(data:object)=>{
      const r=await request('watch/camera',token,data);
      if(!r.ok)throw Error((await r.json()).error);
      return r.json();
    };
    expect((await request('watch/camera',await pair('viewer'),{action:'read'})).status).toBe(403);
    await wait(800);
    expect(server.exitCode).toBeNull();expect(server.pid).toBeTruthy();
    publisher=publish();
    await wait(1200);
    await send({action:'connect',address,channel:1});
    await expect.poll(async()=> (await send({action:'read'})).points.length,{timeout:30000}).toBe(1);
    const frame=await send({action:'read'});
    expect(frame.points[0].confidence).toBeGreaterThan(.7);
    expect(Buffer.from(frame.bitmap,'base64').subarray(0,2).toString()).toBe('BM');
    expect(frame.analyzed).toBeGreaterThan(0);
    console.log('PASS H.264 → shared bitmap → ONNX CPU',frame.points[0]);
    const pin='357219';
    const {id}=await send({action:'arm',pin,gate:defaultGate,sound:true});
    console.log('Armed without a browser. Holding the stationary source for 13 seconds.');
    await wait(13000);
    expect(host.radio.read().alarm).toBeNull();
    publisher.kill();
    await expect.poll(()=>host.radio.read().feedLost,{timeout:18000}).toBe(true);
    publisher=publish();
    await expect.poll(()=>host.radio.read().feedLost,{timeout:35000}).toBe(false);
    expect(host.radio.read().alarm).toBeNull();
    expect(tones).toBe(1);
    expect(host.radio.read().events.map(e=>e.kind)).toEqual(['recovered','lost','armed']);
    const incidents=await (await request('watch/incidents',token)).json();
    expect(incidents).toHaveLength(1);
    expect(incidents[0].relatedEventIds).toEqual([host.radio.read().events[1].observation?.eventId]);
    expect(host.radio.read().events[1].observation?.sourceKind).toBe('replay');
    expect((await request('watch',token,{action:'disarm',id,pin})).ok).toBe(true);
    expect((await send({action:'read'})).connected).toBe(false);
    console.log('PASS no UI, still scene, single fault, alert, independent Mongo incident, reconnect, PIN disarm');
  }finally{
    camera.close();engine.close();publisher?.kill();server.kill();await host.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
