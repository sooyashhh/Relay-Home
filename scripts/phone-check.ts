import {selectFrames} from './annotated-frames';
import assert from 'node:assert/strict';
import {request} from 'node:https';
import {resolve,join} from 'node:path';
import {mkdtemp} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {setTimeout as wait} from 'node:timers/promises';
import {build} from 'esbuild';
import {homeFixture} from './home-fixture';
import {localVision} from './windows/vision';
import {networkCamera} from './windows/rtsp';
import {incidentPhotos} from './windows/photos';
import {defaultGate,defaultZone,wholeFrame,fullHeightGate} from '@relay/core';

// Decode the recorded samples off the HTTPS server event loop. A long
// synchronous extraction can strand an idle keep-alive socket between cases.
const runTool=promisify(execFile);
async function loadReplay(folder:string,name:string,indices:number[],maxBuffer:number){
  const {stdout}=await runTool('ffmpeg',['-v','error','-i',join(folder,name),'-an',
    '-vf','select='+selectFrames(indices)+',scale=416:234','-fps_mode','passthrough',
    '-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer,windowsHide:true,encoding:'buffer'});
  return stdout;
}

export async function phoneSetup(){
  const dir=await mkdtemp(resolve('.relay-cache/phone-'));
  const worker=join(dir,'vision.cjs');
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',
    target:'node22',format:'cjs',external:['onnxruntime-node'],outfile:worker});
  process.env.RELAY_HOME_DATA=dir;
  const fx=await homeFixture(),vision=localVision(worker);
  const photos=incidentPhotos(dir,fx.host.radio);
  const decoder=resolve('.relay-cache/one-click/decoder/ffmpeg.exe');
  const counts={wide:0,base:0,unexpected:0};
  const camera=networkCamera(fx.host.radio,{async inspect(req){
    const result=await vision.inspect(req);
    if(result.directionalBodies){
      counts.wide++;
      if(!req.directional||result.personBackend!=='dml')counts.unexpected++;
    }else if(req.directional)counts.base++;
    return result;
  }},()=>{},true,undefined,decoder,photos);
  return {...fx,photos,decoder,counts,async close(){camera.close();vision.close();await photos.flush();await fx.close();}};
}
async function run(){
  const {origin,host,admin,send,close,cert,photos,decoder,counts}=await phoneSetup();
  try{
    async function pair(){
      const code=(await (await admin('issue')).json()).code;
      return (await send({action:'pair',code})).cookie.split(';')[0];
    }
    const cookie=await pair(),other=await pair();
    const action=async(data:object)=>{
      const result=await send(data,cookie);
      if(result.status!==200)throw Error(result.body.slice(0,160));
      return JSON.parse(result.body);
    };
    const frame=execFileSync(decoder,['-loglevel','error','-i',resolve('.relay-cache/rtsp27/person.png'),
      '-vf','scale=416:416:force_original_aspect_ratio=decrease,pad=416:416:0:0:gray','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{windowsHide:true});
    const black=Buffer.alloc(frame.length);
    let stream='',seq=0;
    const post=(data:Buffer,who=cookie,n=++seq,key=stream,site=origin,height=416)=>new Promise<number>((ok,fail)=>{
      const req=request(origin+'/home/frame',{method:'POST',ca:cert,headers:{Origin:site,Cookie:who,'X-Relay-Home':'1',
        'Content-Type':'application/octet-stream','X-Relay-Stream':key,'X-Relay-Seq':n,'X-Relay-Width':'416','X-Relay-Height':String(height)}},res=>{
        res.resume();res.on('end',()=>ok(res.statusCode!));
      });
      req.on('error',fail);req.end(data);
    });
    const start=async()=>{stream=(await action({action:'phoneStart'})).stream;};
    const read=async()=>JSON.parse((await send({action:'read'},other)).body);
    const hold=async(image:Buffer,duration:number)=>{
      const until=Date.now()+duration;
      do{assert.equal(await post(image),204);await wait(200);}while(Date.now()<until);
    };
    await start();
    assert.equal(await post(frame,''),401);
    assert.equal(await post(frame,other),409);
    assert.equal(await post(frame,cookie,++seq,'bad'),400);
    assert.equal(await post(frame,cookie,++seq,stream,'https://wrong.example'),403);
    assert.equal(await post(frame.subarray(0,10)),400);
    assert.equal(await post(Buffer.alloc(frame.length+1)),413);
    assert.equal(await post(frame),204);
    assert.equal(await post(frame,cookie,seq),400);
    assert.equal((await send({action:'phoneStart'},other)).status,400);
    assert.equal((await send({action:'arm',gate:defaultGate,pin:'112233',sound:false},other)).status,400);
    console.log('PASS owner, origin, size, replay, exclusive use and arm boundaries');
    for(let i=0;i<35;i++){
      await hold(frame,200);
      if((await read()).frame.points.length)break;
    }
    const preview=(await read()).frame;
    assert(preview.phone&&!preview.mine&&preview.healthy&&preview.points.length>0);
    assert.equal(Buffer.from(preview.bitmap,'base64').toString('ascii',0,2),'BM');
    if(process.argv.includes('--coverage')){
      // Fixed academic replay, isolated transport only. Never archive pixels.
      const clip=resolve('.relay-cache/night-review/MOT17-04-DPM-raw.mp4');
      const digest=createHash('sha256').update(readFileSync(clip)).digest('hex');
      assert.ok(readFileSync('evidence/entry/night-inputs.sha256','utf8').includes(digest+'  MOT17-04-DPM-raw.mp4'));
      const pixels=execFileSync('ffmpeg',['-v','error','-i',clip,'-an','-vf','select=eq(n\\,24),scale=416:234',
        '-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{windowsHide:true});
      assert.equal(pixels.length,416*234*4);
      const crowd=Buffer.alloc(frame.length,114);
      pixels.copy(crowd);
      await hold(crowd,1700);
      const full=(await read()).frame;
      assert.equal(full.points.length,12);
      assert.equal(full.limited,true);
      await hold(frame,1000);
      const reduced=(await read()).frame;
      assert.equal(reduced.points.length,1);
      assert.equal(reduced.limited,true);
      await hold(frame,2800);
      assert.equal((await read()).frame.limited,false);
      assert.equal(host.radio.read().id,null);
      console.log('PASS real crowd through HTTPS, brief retention and clearing without arming');
    }
    const pin='351833';
    const arm=async(mode:string)=>action({action:'phoneArm',stream,pin,mode,gate:defaultGate,directional:mode==='motion',
      zone:defaultZone,profile:'Away',family:false,fallWatch:false,pictures:'priority',sound:false});
    const {id}=await arm('motion');
    await hold(frame,1500);
    assert.equal(host.radio.read().alarm,null);
    await hold(black,3000);
    assert.equal(host.radio.read().alarm,'obscured');
    await action({action:'phoneStop',stream});
    await wait(800);
    assert(host.radio.read().feedLost);
    assert.equal(await post(frame),400);
    await start();await hold(frame,2700);
    assert(!host.radio.read().feedLost);
    assert.equal(host.radio.read().events.filter(e=>e.kind==='lost').length,1);
    assert.equal((await send({action:'disarm',id,pin:'000000'},cookie)).status,403);
    await action({action:'disarm',id,pin});
    await photos.flush();
    assert.equal((await photos.access('list','')).items?.length,1);
    console.log('PASS actual ONNX over HTTPS, quiet person, obstruction, encrypted snapshot, loss, recovery, PIN');
    // Four independent corner trials with a static textured background.
    const still=Buffer.from(frame);
    for(let i=0;i<416*416;i++)still.fill(70+((i%416>>4)+(Math.floor(i/416)>>4))%2*50,i*4,i*4+3);
    for(const [x0,y0] of [[0,0],[352,0],[0,352],[352,352]]){
      const moving=Buffer.from(still);
      for(let y=y0;y<y0+64;y++)for(let x=x0;x<x0+64;x++)moving.fill(210,(416*y+x)*4,(416*y+x)*4+3);
      await start();await hold(still,1400);
      const local=(await action({action:'read',localPreview:true})).frame;
      assert(local.ready&&local.mine&&!local.bitmap);
      assert((await read()).frame.bitmap);
      const full=await action({action:'phoneArm',stream,pin,mode:'motion',gate:defaultGate,directional:false,
        zone:wholeFrame,profile:'Away',family:false,fallWatch:false,pictures:'off',sound:false});
      await hold(still,1000);
      assert.equal(host.radio.read().alarm,null);
      for(let i=0;i<10;i++){assert.equal(await post(i%2?still:moving),204);await wait(200);}
      assert(host.radio.read().events.some(e=>e.id===full.id&&e.kind==='movement'));
      await action({action:'disarm',pin,id:full.id});
    }
    console.log('PASS full-frame HTTPS, no return pixels to local view, quiet scene, four corner alerts and PIN disarm');
    for(const mode of ['item','door','window']){
      await start();await hold(frame,1200);
      const watch=await arm(mode);
      if(mode==='door'){
        await action({action:'phoneVisitor',id:watch.id,stream,pin});
        assert(host.radio.read().allowUntil);
      }
      if(mode==='item'){
        const changed=Buffer.from(frame);
        for(let y=120;y<296;y++)for(let x=120;x<296;x++)for(let k=0;k<3;k++)changed[(y*416+x)*4+k]^=255;
        await hold(changed,3500);
        assert(host.radio.read().events.some(e=>e.id===watch.id&&e.kind==='changed'));
      }
      await action({action:'disarm',pin,id:watch.id});
    }
    // Move a scaled still in a controlled replay. The worker must find real
    // body boxes from uploaded pixels, with no synthetic tracker inputs.
    const move=(left:number)=>{
      const out=Buffer.alloc(frame.length,114);
      for(let y=0;y<244;y++)for(let x=0;x<244;x++){
        const from=(Math.floor(y*416/244)*416+Math.floor(x*416/244))*4;
        const to=((y+47)*416+x+left)*4;
        out.writeUInt32LE(frame.readUInt32LE(from),to);
      }
      return out;
    };
    await start();await hold(move(4),1500);
    const gateWatch=await arm('motion');
    await hold(move(4),1200);
    assert.equal(host.radio.read().alarm,null);
    for(let x=10;x<=170;x+=10)await hold(move(x),195);
    await hold(move(170),1400);
    const crossings=host.radio.read().events.filter(e=>e.id===gateWatch.id&&e.kind==='intrusion');
    assert.equal(crossings.length,1);
    assert.equal(crossings[0].observation?.sourceId,'laptop-wifi');
    assert.equal(crossings[0].observation?.sourceKind,'replay');
    assert.equal(counts.unexpected,0);
    if(process.env.RELAY_REQUIRE_M==='1'){assert.ok(counts.wide>0);assert.equal(counts.base,0);}
    else if(!process.env.RELAY_DIRECTIONAL_MODELS){assert.ok(counts.base>0);assert.equal(counts.wide,0);}
    console.log('PASS controlled still translation through HTTPS, tracker and exactly one inward incident',counts);
    await action({action:'disarm',pin,id:gateWatch.id});
    if(process.argv.includes('--tracks')){
      await runTool('python',['scripts/personpath.py','--tracks'],{windowsHide:true});
      const folder=resolve('.relay-cache/site28/pp');
      const {indices,name}=JSON.parse(readFileSync(join(folder,'pp169.json'),'utf8')) as {indices:number[];name:string};
      const pixels=await loadReplay(folder,name,indices,80000000);
      const size=416*234*4;
      assert.equal(pixels.length,size*199);
      await start();
      console.log('Night upload started');
      const initial={...counts};
      let hints=0;
      for(let i=0;i<indices.length;i++){
        const begin=performance.now();
        assert.equal(await post(pixels.subarray(i*size,(i+1)*size),cookie,++seq,stream,origin,234),204);
        await wait(145);
        const view=(await read()).frame;
        for(const p of view.tentative??[]){
          assert.ok(view.healthy&&p.confidence>=.2&&p.confidence<.48);
          assert.ok(!('track' in p));
          hints++;
        }
        assert.ok(view.points.every((p:{confidence:number})=>p.confidence>=.48));
        assert.ok(view.points.length+(view.tentative?.length??0)<=12);
        await wait(Math.max(0,200-(performance.now()-begin)));
      }
      assert.ok(hints>0);
      const wide=counts.wide-initial.wide,base=counts.base-initial.base;
      assert.equal(counts.unexpected,0);
      if(process.env.RELAY_REQUIRE_M==='1'){
        assert.ok(wide>0);assert.equal(base,0);
      }else if(!process.env.RELAY_DIRECTIONAL_MODELS){
        assert.ok(base>0);assert.equal(wide,0);
      }
      assert.equal(host.radio.read().id,null);
      await action({action:'phoneStop',stream});
      console.log('PASS night 169 HTTPS unarmed preview, no identifiers, separate tentative observations',{hints,wide,base});
    }
    if(process.argv.includes('--personpath')){
      // Noncommercial integration replay only. Use real network frames,
      // no profiles, no evidence capture and no claims about handset speed.
      await runTool('python',['scripts/personpath.py'],{windowsHide:true});
      const folder=resolve('.relay-cache/site28/pp');
      const {indices,name}=JSON.parse(readFileSync(join(folder,'pp63.json'),'utf8')) as {indices:number[];name:string};
      const samples=await loadReplay(folder,name,indices,32000000);
      const size=416*234*4;
      assert.equal(samples.length,size*75);
      const upload=async(i:number)=>{
        assert.equal(await post(samples.subarray(i*size,(i+1)*size),cookie,++seq,stream,origin,234),204);
      };
      await start();
      for(let i=0;i<7;i++){await upload(0);await wait(200);}
      const gate=fullHeightGate();
      const watch=await action({action:'phoneArm',stream,pin,mode:'motion',gate,directional:true,
        zone:defaultZone,profile:'Away',family:false,fallWatch:false,pictures:'off',sound:false});
      assert.deepEqual((await read()).frame.gate,gate);
      for(let i=0;i<indices.length;i++){await upload(i);await wait(200);}
      await wait(450);
      const events=host.radio.read().events.filter(e=>e.id===watch.id);
      assert.ok(!events.some(e=>e.kind==='lost'||e.kind==='visionLost'));
      const entries=events.filter(e=>e.kind==='intrusion');
      assert.ok(entries.length>0);
      assert.ok(entries.every(e=>e.observation?.sourceKind==='replay'&&e.observation.sourceId==='laptop-wifi'));
      await action({action:'disarm',pin,id:watch.id});
      console.log('PASS full-height PersonPath22 63 via HTTPS',entries.length,'entry events');
    }
    await start();
    await admin('revoke');
    assert.equal(await post(frame),401);
    console.log('PASS item removal proxy, door visitor, window arming and revoked uploader');
  }finally{await close();}
}
if(!process.argv.includes('--browser'))run().catch(e=>{console.error(e);process.exitCode=1;});
