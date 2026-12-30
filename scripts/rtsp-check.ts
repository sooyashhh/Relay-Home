import {createHash} from 'node:crypto';
import {recorderFixture} from './recorder-fixture';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
import {resolve,join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium,expect} from '@playwright/test';
import {pairWindow} from './demo-session';
import {testService} from './test-service';
import {networkCamera} from './windows/rtsp';
import {localVision} from './windows/vision';
import {defaultGate,gateTracker} from '@relay/core';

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
    'hls: false','webrtc: false','moq: false','paths:','  fixture:','  fixture-night:','',
  ].join('\n'));
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',
    target:'node22',format:'cjs',external:['onnxruntime-node'],outfile:worker});
  const host=await testService(1000,0,undefined,undefined,'replay');
  const engine=localVision(worker);
  let tones=0;
  const recorder=await recorderFixture(address);
  let delayed=false;
  const timed={async inspect(req:Parameters<typeof engine.inspect>[0]){
    const start=performance.now();
    const output=await engine.inspect(req);
    // Reproduce contention deterministically without changing a prediction.
    if(delayed)await wait(Math.max(0,200-(performance.now()-start)));
    return output;
  }};
  const camera=networkCamera(host.radio,timed,()=>{tones++;},true,recorder.port,
    process.argv.includes('--bundled')?resolve('.relay-cache/one-click/decoder/ffmpeg.exe'):'ffmpeg');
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
    if(process.argv.includes('--browser')){
      const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']});
      try{
        const page=await pairWindow(browser,host,'examiner',true);
        const errors:string[]=[];
        page.on('pageerror',e=>errors.push(e.message));
        const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
        await click('Theft watch');
        await expect(page.getByText(/For live video from iPhone or Android/)).toBeVisible();
        for(const width of [390,1366]){
          await page.setViewportSize({width,height:width===390?844:768});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
          await page.screenshot({path:join(cwd,'source-'+width+'.png'),fullPage:true});
        }
        await page.getByRole('button',{name:/Network camera or recorder/}).click();
        await expect(page.getByRole('button',{name:'Find my cameras'})).toBeVisible();
        await page.screenshot({path:join(cwd,'setup-desktop.png')});
        await page.setViewportSize({width:390,height:844});
        await expect(page.locator('header .appearance')).toBeHidden();
        await page.screenshot({path:join(cwd,'setup.png')});
        const started=Date.now();
        await click('Find my cameras');
        await expect(page.getByRole('combobox',{name:'Camera or recorder'})).toBeVisible();
        await expect(page.locator('select[name=unit] option')).toHaveText('Test recorder · 1');
        await page.getByLabel('Camera username').fill('test-viewer');
        await page.getByLabel('Camera password').fill(recorder.password);
        await click('Show channels');
        await page.getByRole('combobox',{name:'Video channel'}).selectOption({label:'Front door'});
        await click('Preview camera');
        await expect(page.getByText('1 detected',{exact:true})).toBeVisible({timeout:30000});
        await click('Save this camera');
        await expect(page.getByText('Saved securely on this Windows account.')).toBeVisible({timeout:10000});
        expect((await readFile(join(cwd,'recorder.sealed'))).includes(recorder.password)).toBe(false);
        console.log('PASS discovery, credential digest, channel, real decoder and DPAPI save in',Date.now()-started,'ms');
        await click('Stop preview');
        await page.getByRole('button',{name:/Network camera or recorder/}).click();
        await click('Open saved camera');
        await expect(page.getByText('1 detected',{exact:true})).toBeVisible({timeout:30000});
        await click('Stop preview');
        await page.getByRole('button',{name:/Network camera or recorder/}).click();
        await click('Forget saved camera');
        await expect(page.getByText('Open saved camera')).toHaveCount(0);
        expect((await send({action:'options'})).saved).toBe(false);
        await page.getByText('Advanced · RTSP address').click();
        await expect(page.locator('.nw-setup code')).toHaveCSS('display','inline');
        await page.getByLabel('RTSP address').fill(address);
        await click('Test connection');
        await expect(page.getByText('1 detected',{exact:true})).toBeVisible({timeout:30000});
        const shot=async(name:string,width:number)=>{
          await page.setViewportSize({width,height:width===390?844:768});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
          await page.screenshot({path:join(cwd,name+'.png'),fullPage:true});
        };
        await shot('mobile',390);
        await click('Full height');
        await expect(page.locator('.gate-overlay polygon')).toHaveAttribute('points','50,0 100,0 100,100 50,100');
        await shot('height-mobile',390);
        await shot('height-desktop',1366);
        await click('Flip direction');
        await expect(page.locator('.gate-overlay polygon')).toHaveAttribute('points','50,0 0,0 0,100 50,100');
        await click('Full height');
        await expect(page.getByRole('button',{name:'Full height'})).toHaveAttribute('aria-pressed','false');
        await page.setViewportSize({width:390,height:844});
        await page.getByLabel('Line endpoint 1').press('ArrowRight');
        await click('Zone');
        const corner=await page.getByLabel('Zone corner 2').boundingBox();
        if(!corner)throw Error('Missing corner');
        await page.mouse.move(corner.x+22,corner.y+22);await page.mouse.down();
        await page.mouse.move(corner.x+2,corner.y+32,{steps:5});await page.mouse.up();
        await shot('desktop',1366);
        await page.locator('input[name=pin]').fill(pin);
        await click('Arm entrance');
        await expect(page.getByText('Armed',{exact:true})).toBeVisible();
        const setup=await send({action:'read'});
        expect(setup.gate.a.x).toBeCloseTo(.48);
        expect(setup.gate.area[1].x).toBeLessThan(.91);
        await page.close();
        const active=host.radio.read().id;
        await wait(7200);
        expect(host.radio.read().id).toBe(active);
        expect(host.radio.read().feedLost).toBe(false);
        const owner=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
        const grant=await (await request('home-devices',token,{action:'issue'})).json();
        await owner.goto(host.url+'/home/');
        await owner.getByLabel('Six-digit browser code').fill(grant.code);
        await owner.getByRole('button',{name:'Connect to hub'}).click();
        const picture=owner.getByAltText('Current entrance camera frame');
        await expect(picture).toBeVisible({timeout:10000});
        await expect.poll(()=>picture.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBe(416);
        await expect(owner.getByText('1 detected',{exact:true})).toBeVisible({timeout:10000});
        await expect(owner.getByRole('heading',{name:'Armed',exact:true})).toBeVisible();
        await owner.screenshot({path:join(cwd,'home-camera.png'),fullPage:true});
        await owner.setViewportSize({width:1366,height:768});
        await owner.screenshot({path:join(cwd,'home-camera-wide.png'),fullPage:true});
        await owner.close();
        console.log('PASS separate homeowner profile received the actual 416 px decoder image and CPU detection');
        const reopened=await pairWindow(browser,host,'examiner',true);
        await expect(reopened.getByText('1 detected',{exact:true})).toBeVisible({timeout:15000});
        await reopened.setViewportSize({width:390,height:844});
        await reopened.screenshot({path:join(cwd,'armed.png'),fullPage:true});
        // Separate labelled replay, never interpreted as an ONNX result.
        const track=gateTracker(setup.gate);
        const replay=async(xs:number[],start:number)=>{
          for(const [index,x] of xs.entries()){
            for(const crossing of track([{x,y:.65,confidence:.89}],start+index*250)){
              const pulse={action:'pulse',id:active,signal:'intrusion',percent:0,crossing};
              await host.radio.desktop(pulse);await host.radio.desktop(pulse);
            }
          }
        };
        await replay([.21,.24,.27,.31,.36],0);
        expect(host.radio.read().alarm).toBeNull();
        await replay([.39,.44,.53,.62,.69],1250);
        await expect(reopened.getByText(/crossed inward and stayed inside/)).toHaveCount(1);
        const records=await (await request('watch/incidents',token)).json();
        expect(records.filter((i:{severity:string})=>i.severity==='high')).toHaveLength(1);
        await reopened.screenshot({path:join(cwd,'incident.png'),fullPage:true});
        console.log('PASS separate synthetic track → one explained replay incident persisted and rendered');
        await reopened.locator('input[name=pin]').fill(pin);
        await reopened.getByRole('button',{name:'Disarm watch'}).click();
        await expect.poll(()=>host.radio.read().id).toBeNull();
        expect(errors).toEqual([]);
        console.log('PASS browser phone + desktop, line keyboard, zone drag, background continuity and PIN disarm');
      }finally{await browser.close();}
    }
    if(process.argv.includes('--night')){
      // Noncommercial PersonPath22 research replay. Start on a distinct
      // path so the still fixture cannot supply a passing frame.
      const clip=resolve('.relay-cache/site28/pp/uid_vid_00169.mp4');
      expect(createHash('sha256').update(await readFile(clip)).digest('hex')).toBe(
        'c43ce30dc4325c985b5bdd9c89535b5a7cdc0c9f02003e3fde6a8d5b63e72416');
      publisher.kill();
      const route=address+'-night';
      publisher=spawn('ffmpeg',['-v','error','-nostdin','-stream_loop','-1','-re','-i',clip,'-an',
        '-vf','fps=12,scale=832:468','-c:v','libx264','-preset','ultrafast','-tune','zerolatency',
        '-crf','18','-g','12','-f','rtsp','-rtsp_transport','tcp',route],opts);
      const browser=await chromium.launch({headless:true,channel:'chrome'});
      try{
        const view=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
        const errors:string[]=[];
        view.on('pageerror',e=>errors.push(e.message));
        const grant=await (await request('home-devices',token,{action:'issue'})).json();
        await view.goto(host.url+'/home/');
        await view.getByLabel('Six-digit browser code').fill(grant.code);
        await view.getByRole('button',{name:'Connect to hub'}).click();
        await expect(view.getByRole('heading',{name:'Disarmed'})).toBeVisible();
        await view.getByRole('button',{name:'Browser connected'}).click();
        expect(publisher.exitCode).toBeNull();
        const before=host.radio.read().events.length;
        await send({action:'connect',address:route,channel:1});
        delayed=process.argv.includes('--slow-worker');
        console.log('Night preview started',delayed?'200 ms minimum round trip':'native');
        let after=0,peak=0,hints=0,observations=0;
        const begin=Date.now(),end=begin+65000;
        const duration=process.argv.includes('--overlap')?45000:0;
        let first50=0,reads=0;
        let rendered=false;
        while(Date.now()<end){
          const sample=await send({action:'read',after});reads++;
          if(sample.healthy&&sample.analyzed===sample.seq&&sample.seq>after){
            after=sample.seq;observations++;
            if(observations===50)first50=Date.now()-begin;
            expect(sample.fixture).toBe(true);
            peak=Math.max(peak,sample.points.length);
            expect(sample.points.length+sample.tentative.length).toBeLessThanOrEqual(12);
            for(const p of sample.points)expect(p.confidence).toBeGreaterThanOrEqual(.48);
            for(const p of sample.tentative){
              expect(Object.keys(p).sort()).toEqual(['confidence','x','y']);
              expect(p.confidence).toBeGreaterThanOrEqual(.2);
              expect(p.confidence).toBeLessThan(.48);hints++;
            }
          }else if(sample.analyzed!==sample.seq||!sample.healthy)expect(sample.tentative).toEqual([]);
          rendered||=await view.evaluate(()=>!!document.querySelector('.picture .uncertain')&&
            !!document.querySelector('.uncertain-key')?.textContent?.includes('Uncertain track'));
          if(rendered&&observations>=50&&peak>=3&&hints>0&&Date.now()-begin>=duration)break;
          await wait(65);
        }
        console.log('Night read timing',{reads,first50,elapsed:Date.now()-begin});
        console.log('Night 169 H.264 preview samples (timing dependent)',{observations,peak,hints,rendered});
        expect(observations).toBeGreaterThanOrEqual(50);
        expect(peak).toBeGreaterThanOrEqual(3);
        expect(hints).toBeGreaterThan(0);
        expect(rendered).toBe(true);
        expect(host.radio.read().id).toBeNull();
        expect(host.radio.read().events).toHaveLength(before);
        await send({action:'stop'});
        await expect(view.locator('.picture img,.live-backdrop,.uncertain')).toHaveCount(0);
        expect((await send({action:'read'})).tentative).toEqual([]);
        expect(errors).toEqual([]);
        console.log('PASS night RTSP → decoder → ONNX → homeowner uncertainty and teardown');
      }finally{await browser.close();}
    }
  }finally{
    recorder.close();camera.close();engine.close();publisher?.kill();server.kill();await host.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
