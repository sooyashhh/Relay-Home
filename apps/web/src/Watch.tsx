import {Icon} from './HomeTour';
import {NetworkWatch,type CameraApi} from './NetworkWatch';
import {PhonePreview} from './SecurityHome';
import {GateEditor,GateTools} from './GateEditor';
import {defaultGate,validGate,presenceOnly,type Crossing} from '@relay/core';
import {PeoplePanel,TrayPrompt,analyse} from './PeoplePanel';
import {ProtectionSettings,Safety,safety} from './Safety';
import {Companion,InstalledInput,requestFeed,type Input} from './CameraInputs';
import {snapshot} from '../../../packages/core/src/camera-sample';
import {fullFeed,tileSource,tileName,gridSizes,type Tile} from '../../../packages/core/src/recorder';
import {shouldCapture,type Profile,type CaptureChoice} from '../../../packages/core/src/protection';
import type {VisionMode} from '../../../packages/core/src/camera-sample';
import React, { useEffect, useRef, useState } from 'react';
import { defaultZone, detector, frameH, frameW, measureFrame, watchLabels,
  modeNames, modeHelp, isEntryMode, type WatchMode, type WatchSignal, type WatchState } from '@relay/core';

export function tone(ctx: AudioContext) {
  if (ctx.state!=='running') return;
  for (const offset of [0,.33]) {
    const o=ctx.createOscillator(), g=ctx.createGain(), at=ctx.currentTime+offset;
    o.frequency.value=offset?740:554;
    g.gain.setValueAtTime(0,at);
    g.gain.linearRampToValueAtTime(.095,at+.03);
    g.gain.exponentialRampToValueAtTime(.0001,at+.29);
    o.connect(g).connect(ctx.destination);
    o.start(at);o.stop(at+.32);
  }
}

export function Watch({watch,online,send,linkPhone,cameraApi}:{
  cameraApi:CameraApi;
  linkPhone:()=>Promise<{code:string}>;
  watch:WatchState; online:boolean; send:(data:object)=>Promise<WatchState>;
}) {
  const video=useRef<HTMLVideoElement>(null), stream=useRef<MediaStream|null>(null);
  const audio=useRef<AudioContext|null>(null);
  const sensor=useRef<ReturnType<typeof detector>|null>(null);
  const baseline=useRef<Uint8Array|null>(null);
  const lastFrame=useRef(0);
  const [preview,setPreview]=useState(false), [busy,setBusy]=useState(false);
  const [cameraCode,setCameraCode]=useState('');
  const [network,setNetwork]=useState(false);
  const [keep,setKeep]=useState(false);
  const [fallWatch,checkFalls]=useState(false);
  const [input,setInput]=useState<Input>({kind:'device',id:''});
  const [tile,selectTile]=useState<Tile>(fullFeed);
  function changeTile(next:Tile){
    if(armed||busy)return;
    baseline.current=null;lastFrame.current=0;setZone(defaultZone);selectTile(next);
  }
  const [vision,setVision]=useState<VisionMode>(analyse?'people':'off');
  const [profile,choose]=useState<Profile>('Away'),[pictures,capture]=useState<CaptureChoice>('off');
  const continuous=(window as Window & {relayContinuous?:(cfg:object)=>Promise<boolean>}).relayContinuous;
  const [pin,setPin]=useState(''), [mode,setMode]=useState<WatchMode>('item');
  const [zone,setZone]=useState(defaultZone);
  const [warning,setWarning]=useState(''), [lost,setLost]=useState(false);
  const [pulseFailed,setPulseFailed]=useState(false);
  const [percent,setPercent]=useState(0), [sound,setSound]=useState(true);
  const [localAlarm,setLocalAlarm]=useState<WatchSignal|null>(null);
  const queue=useRef<{signal:WatchSignal|'familySeen';percent:number;observedAt:number;crossing?:Crossing}[]>([]);
  const [gate,setGate]=useState(defaultGate),[directed,direct]=useState(true);
  const [clock,setClock]=useState(Date.now);
  useEffect(()=>{
    if(!watch.allowUntil)return;
    setClock(Date.now());
    const timer=setInterval(()=>setClock(Date.now()),500);
    return ()=>clearInterval(timer);
  },[watch.allowUntil]);
  const remaining=Math.max(0,Math.ceil(((watch.allowUntil??0)-clock)/1000));
  const id=watch.id, armed=!!id;
  const alarm=watch.alarm??localAlarm;
  const remote=armed&&watch.source==='phone';
  const tray=armed&&watch.background;
  const failed=watch.feedLost||!online||(!remote&&!tray&&(lost||!preview));
  const showing=armed?watch.mode:mode;
  const directional=armed?!!watch.directional:showing==='motion'&&vision!=='off'&&directed;
  const expected=watch.events.some(e=>e.id===id&&e.kind==='expected');
  async function admit(){
    if(!id||busy)return;
    setBusy(true);setWarning('');
    try{await send({action:'visitor',id,pin});}
    catch(e){setWarning(e instanceof Error?e.message:'Unable to confirm the visitor.');}
    finally{setPin('');setBusy(false);}
  }
  const status=armed?(failed?'Watch interrupted':alarm?watchLabels[alarm]:'Watch armed'):preview?'Preview only':'Disarmed';
  function stop(){
    stream.current?.getTracks().forEach(track=>track.stop());
    stream.current=null;
    baseline.current=null;
    sensor.current=null;
    setPreview(false);
    setLost(true);
  }
  useEffect(()=>{
    if(armed)setCameraCode('');
    if(remote&&stream.current)stop();
  },[remote,armed]);
  useEffect(()=>{
    if(!cameraCode)return;
    const expiry=setTimeout(()=>setCameraCode(''),300000);
    return ()=>clearTimeout(expiry);
  },[cameraCode]);
  useEffect(()=>()=> {
    stream.current?.getTracks().forEach(track=>track.stop());
    void audio.current?.close();
  },[]);
  async function open(choice:Input={kind:'device',id:''}){
    setBusy(true);setWarning('');
    try{
      const media=await requestFeed(choice);
      if(!video.current) {media.getTracks().forEach(track=>track.stop());return;}
      stream.current=media;
      selectTile(fullFeed);
      const track=media.getVideoTracks()[0];
      setInput(choice.kind==='window'?choice:{kind:'device',id:track.getSettings().deviceId||choice.id});
      setKeep(false);
      track.onended=()=>{if(stream.current===media)setLost(true);};
      video.current.srcObject=media;
      await video.current.play();
      lastFrame.current=performance.now();
      setPreview(true);setLost(false);
    }catch{
      stop();setWarning(choice.kind==='window'?'Choose just the camera app window. Entire screens and browser tabs are rejected.':'Camera unavailable. Check your browser permission and close other camera apps.');
    }finally{setBusy(false);}
  }
  useEffect(()=>{
    if(!preview) return;
    const v=video.current!, canvas=document.createElement('canvas');
    canvas.width=frameW;canvas.height=frameH;
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
    let prior=-1;
    const sample=window.setInterval(()=>{
      const now=performance.now();
      if(v.currentTime===prior || v.readyState<2 || !stream.current?.active || stream.current.getVideoTracks()[0].muted){
        if(now-lastFrame.current>3000) setLost(true);
        return;
      }
      prior=v.currentTime;lastFrame.current=now;
      try{ctx.drawImage(tileSource(tile,v),0,0,frameW,frameH);}
      catch{setLost(true);return;}
      const data=ctx.getImageData(0,0,frameW,frameH).data;
      const frame=new Uint8Array(frameW*frameH);
      for(let i=0;i<frame.length;i++) frame[i]=(data[4*i]*3+data[4*i+1]*6+data[4*i+2])/10;
      baseline.current=frame;
      setLost(false);
      if(!sensor.current)return;
      const result=sensor.current(frame,now);
      setPercent(result.percent);
      if(result.signal&&!(directional&&presenceOnly(result.signal))){
        const signal=result.signal;
        if(!queue.current.some(e=>e.signal===signal))queue.current.push({signal,percent:result.percent,observedAt:Date.now()});
        // The server decides if this particular doorway passage was expected.
        if(signal!=='doorPass')setLocalAlarm(old=>old??signal);
      }
    },200);
    return ()=>clearInterval(sample);
  },[preview,input,tile,directional]);
  const latest=useRef({lost,percent,localAlarm,send});
  latest.current={lost,percent,localAlarm,send};
  useEffect(()=>{
    setPulseFailed(false);
    if(!id||!sensor.current)return;
    const photographed=new Set<string>();
    let sending=false,active=true;
    const pulse=async()=>{
      if(sending)return;
      sending=true;
      const p=latest.current;
      try {
        const event=queue.current[0];
        const result=await p.send({action:'pulse',id,percent:event?.percent??p.percent,
          signal:p.lost?'lost':event?.signal??null,observedAt:event?.observedAt,
          fresh:!p.lost&&performance.now()-lastFrame.current<800,crossing:p.lost?undefined:event?.crossing});
        if(active&&event&&!p.lost&&event===queue.current[0]){
          queue.current.shift();
          if(safety&&video.current&&!photographed.has(event.signal)&&shouldCapture(pictures,event.signal)&&
              result.events.some(e=>e.id===id&&e.kind===event.signal)){
            photographed.add(event.signal);
            try{
              const raw=Date.now()-event.observedAt<=3500&&performance.now()-lastFrame.current<1200?snapshot(tileSource(tile,video.current)):'';
              void safety({action:'capture',id,kind:event.signal,profile,pictures,raw})
                .catch(()=>setWarning('Snapshot missed. Monitoring continues.'));
            }catch{setWarning('Snapshot missed. Monitoring continues.');}
          }
          if(result.alarm)setLocalAlarm(result.alarm);
        }
        if(active)setPulseFailed(false);
      } catch {
        if(active){setLost(true);setPulseFailed(true);}
      } finally {sending=false;}
    };
    const timer=window.setInterval(pulse,900);
    return ()=>{active=false;clearInterval(timer);};
  },[id,profile,pictures,tile]);
  useEffect(()=>{
    if(!armed||!(alarm||failed)||!sound||!audio.current)return;
    const ring=()=>{if(audio.current)tone(audio.current);};
    ring();
    const timer=window.setInterval(ring,3800);
    return ()=>clearInterval(timer);
  },[alarm,failed,armed,sound]);
  async function toggle(){
    setWarning('');setBusy(true);
    try{
      if (id){
        await send({action:'disarm',id,pin});
        stop();setPercent(0);setLocalAlarm(null);
      }else{
        const base=baseline.current;
        if(!base||lost||performance.now()-lastFrame.current>1200) throw Error('Wait for a current camera frame.');
        if(measureFrame(base,base,zone).obscured) throw Error('Select a well-lit area with visible detail.');
        if(continuous&&keep&&input.kind==='device'){
          const ok=await continuous({mode,pin,zone,sound,vision,profile,pictures,tile,gate:directional?gate:undefined,fallWatch:fallWatch&&vision!=='off'});
          stop();setPin('');setLost(false);setKeep(false);
          if(!ok)throw Error('Could not open the same camera in the tray. Check for duplicate camera names or use the foreground preview.');
          return;
        }
        if(sound){
          audio.current??=new AudioContext();
          await audio.current.resume();
        }
        queue.current=[];sensor.current=detector(base,zone,mode,profile);
        await send({action:'arm',mode,pin,...(directional?{directional,input:input.kind}:{})});
      }
      setPin('');
    } catch (e) {
      if(!armed){sensor.current=null;setLocalAlarm(null);}
      setWarning(e instanceof Error?e.message:'Could not update the watch.');
    } finally {setBusy(false);}
  }
  function move(x:number,y:number,width=zone.width){
    const clamp=(v:number)=>Math.max(0,Math.min(1-width,v-width/2));
    setZone({x:clamp(x),y:clamp(y),width,height:width});
  }
  const setup=!armed&&!preview;
  const [shared,mirror]=useState<{bitmap?:string}>();
  const reader=useRef(cameraApi);reader.current=cameraApi;
  const idle=setup&&online&&!network&&!busy&&!cameraCode;
  useEffect(()=>{
    if(!idle){mirror(undefined);return;}
    let active=true,timer:number,expiry:number;
    async function check(){
      try{
        // Observe only. Opening the picker must never keep a camera alive.
        const frame=await reader.current({action:'read',observer:true});
        if(!active)return;
        clearTimeout(expiry);
        mirror(frame.phone?{bitmap:frame.ready?frame.bitmap:undefined}:undefined);
        if(frame.phone)expiry=window.setTimeout(()=>mirror({}),1500);
        timer=window.setTimeout(check,frame.phone?160:1200);
      }catch{if(active){mirror(undefined);timer=window.setTimeout(check,4000);}}
    }
    void check();
    return ()=>{active=false;clearTimeout(timer);clearTimeout(expiry);};
  },[idle]);
  if(armed?watch.input==='rtsp'||watch.input==='wifi':network)return <NetworkWatch watch={watch} online={online}
    api={cameraApi} send={send} back={()=>setNetwork(false)}/>;
  if(idle&&shared)return <main className="guard"><PhonePreview bitmap={shared.bitmap}/></main>;
  return <main className={'guard'+(setup?' source-choice':'')}>
    <div className="guard-title"><div><span className="eyebrow">Private camera</span>
      <h1>{setup?cameraCode?'Link your Android camera':'Choose a camera':armed?'Theft watch':'Set up your watch'}</h1></div><strong className={armed&&(alarm||failed)?'danger':''} role="status">{status}</strong></div>
    <Safety/>
    <div className="guard-grid">
      <section className="guard-stage">
        {preview&&<div className="recorder-controls">
          {armed?<b>{tileName(tile)}</b>:<>
            <label>Recorder layout <select disabled={busy} value={tile.side} onChange={e=>changeTile({side:Number(e.target.value),index:0})}>
              {gridSizes.map(n=><option key={n} value={n}>{n===1?'Single feed':n+' × '+n+' grid'}</option>)}
            </select></label>
            {tile.side>1&&<>
              <div className="tile-buttons" style={{gridTemplateColumns:'repeat('+tile.side+',1fr)'}} aria-label="Camera tile">
                {Array.from({length:tile.side*tile.side},(_,i)=><button key={i} disabled={busy} aria-pressed={i===tile.index}
                  onClick={()=>changeTile({...tile,index:i})}>{i+1}</button>)}
              </div>
              <p>{tileName(tile)} · Count from the top left, across each row. Check the enlarged view before arming. Use an edge-to-edge grid with no toolbar.</p>
            </>}
          </>}
        </div>}
        <div className={'feed'+(directional&&preview&&!armed?' gate-feed':'')}>
          <div className="feed-crop">
          <video muted playsInline ref={video} hidden={!preview} aria-label="Private local camera preview"
            style={{width:tile.side*100+'%',height:tile.side*100+'%',left:-(tile.index%tile.side)*100+'%',top:-Math.floor(tile.index/tile.side)*100+'%'}}/>
          </div>
          {preview&&directional?<GateEditor gate={gate} change={setGate} locked={armed||busy}/>:preview?<button className="move-region" disabled={armed||busy} aria-label="Move watched area"
            onKeyDown={e=>{
              const i=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
              if(i<0)return;e.preventDefault();
              move(zone.x+zone.width/2+[-.025,.025,0,0][i],zone.y+zone.height/2+[0,0,-.025,.025][i]);
            }}
            onClick={e=>{
              if(!e.detail)return;
              const r=e.currentTarget.getBoundingClientRect();
              move((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
            }}>
            <span className={isEntryMode(showing)&&!armed?'guide-bands':''} style={{left:zone.x*100+'%',top:zone.y*100+'%',width:zone.width*100+'%',height:zone.height*100+'%'}} />
          </button>:armed?<div className="no-camera">
            <Icon name={remote?'phone':'laptop'} size={56}/>
            <h2>{tray?'Windows tray watch':remote?'Android camera':'No local preview'}</h2>
            <p>{tray?'You can close this window. Reopen Relay Home to disarm.':remote?'Only events are shared. The camera image stays on your phone.':'Disarm this watch before starting another.'}</p>
          </div>:cameraCode?<div className="link-instructions">
            <Icon name="phone" size={32}/>
            <h2>Enter this code on your phone</h2>
            <strong className="camera-code">{cameraCode}</strong>
            <p>On your paired phone, choose <b>Set up camera</b> and turn on <b>Share with laptop</b>. Enter this camera code within five minutes.</p>
            <details><summary>Using a USB cable?</summary>
              <p>In Open simulation, choose Phone camera and Link to laptop. Use the USB endpoint {location.origin}.</p>
            </details>
            <button onClick={()=>setCameraCode('')}>Hide code</button>
          </div>:<div className="camera-choices">
            <button disabled={busy||!online} onClick={()=>void open()} aria-label="Enable camera">
              <Icon name="laptop" size={36}/><b>Laptop webcam</b>
              <span>Preview the view and mark the area you want to watch.</span>
              <strong>{busy?'Opening camera…':'Enable camera'} <Icon name="arrow"/></strong>
            </button>
            <button disabled={busy||!online} aria-label="Link Android camera" onClick={async()=>{
              setBusy(true);
              try{setCameraCode((await linkPhone()).code);setWarning('');}
              catch{setWarning('Unable to link a camera. Check the laptop connection.');}
              finally{setBusy(false);}
            }}>
              <Icon name="phone" size={36}/><b>Android app</b>
              <span>Link the native app for camera alerts. Video stays on the phone.</span>
              <strong>Link Android camera <Icon name="arrow"/></strong>
            </button>
          </div>}
        </div>
        {setup&&!cameraCode&&<>
          <p className="privacy-line">For live video from iPhone or Android, open Home app &amp; browser access on this laptop. Pair by QR, then choose Use this phone as a camera on the phone.</p>
          <button className="nw-open" onClick={()=>setNetwork(true)} disabled={busy||!online}>
            <Icon name="laptop" size={24}/><span>Network camera or recorder<small>RTSP · Keep watching on the Windows hub</small></span><Icon name="arrow"/>
          </button>
          <InstalledInput open={open} busy={busy||!online}/>
        </>}
        {!setup&&<div className="guard-foot">{tray?<b>Windows · {status}</b>:remote?<b>{watch.feedLost?'Camera offline':'Android · '+status}</b>:directional?<span>{armed?'Watching inward crossings':'Drag the handles or use the arrow keys.'}</span>:armed?<b>Changed pixels · {percent}%</b>:<span>{preview?'Click a location or use arrow keys to move the box.':'Camera off'}</span>}
          {preview&&<button onClick={()=>{stop();if(!armed){setPin('');setKeep(false);}}} disabled={busy}>Stop camera</button>}</div>}
        {tray&&id&&analyse&&<TrayPrompt id={id}/>}
        {preview&&input.kind==='window'&&<p className="privacy-line">CCTV window · Foreground only. Check that the live clock advances. A paused recording can look like an empty room.</p>}
        {preview&&<Companion disabled={busy} exclude={input.kind==='device'?input.id:undefined}/>}
        {preview&&analyse&&!remote&&!tray&&<PeoplePanel key={tile.side+'-'+tile.index} tile={tile} video={video} id={id} mode={vision} profile={profile} fallWatch={fallWatch} setMode={setVision} busy={busy}
          gate={directional?gate:undefined} publish={(signal,crossing)=>{
            if(!sensor.current||directional&&presenceOnly(signal))return;
            queue.current.push({signal,percent:0,observedAt:Date.now(),crossing});
            if(signal!=='familySeen')setLocalAlarm(signal);
          }}/>}
        {setup&&<p className="privacy-line">No continuous video or audio recording. Optional incident photos and family profiles stay on the camera device or hub.</p>}
        {setup&&warning&&<p role="alert">{warning}</p>}
      </section>
      {!setup&&<section className="guard-controls">
        {armed?<h2>{modeNames[showing]} watch</h2>:<>
        <h2>What are you watching?</h2>
        <div className="guard-modes camera-modes">{(['door','window','item','motion'] as const).map(k=><button disabled={busy} key={k} aria-pressed={showing===k} onClick={()=>setMode(k)}>{modeNames[k]}</button>)}</div>
        {showing==='motion'&&vision!=='off'&&<label className="sound-toggle"><input type="checkbox" disabled={busy} checked={directed} onChange={e=>direct(e.target.checked)}/> Require an inward crossing</label>}
        <p>{directional?'Mark the entry line and shaded zone. Point the arrow inward. Keep the whole person in view.':modeHelp[showing]}</p>
        {directional&&<GateTools gate={gate} change={setGate} locked={busy}/>}</>}
        {!armed&&<ProtectionSettings directional={directional} profile={profile} choose={choose} pictures={pictures} capture={capture} people={vision!=='off'} busy={busy}/>}
        {!armed&&vision!=='off'&&<>
          <label className="sound-toggle"><input type="checkbox" disabled={busy} checked={fallWatch} onChange={e=>checkFalls(e.target.checked)}/> Possible fall alerts · Experimental</label>
          {fallWatch&&<p>Use a fixed, full-body view of one person. Can miss falls or mistake lying down for a fall. No automatic calls.</p>}
        </>}
        {armed&&preview&&!remote&&<p>{profile} mode · Snapshots {pictures==='off'?'off':'enabled'}</p>}
        {armed&&showing==='door'&&!failed&&!alarm&&<div className="visitor-status" role="status">
          {expected?'Expected passage recorded. Another crossing will raise an alert.':remote?'Allow an expected visitor on the phone running this camera.':remaining?
            'One expected crossing · '+remaining+' s left':'Expecting someone? Check who it is, then use your PIN to allow one crossing within 30 seconds.'}
        </div>}
        {armed && (failed||alarm)&&<div className="danger" role="alert">{failed?'Monitoring interrupted. Check the camera and connection.':watchLabels[alarm!]+'. Review the scene.'} Disarm and check the area before rearming.</div>}
        {!armed&&preview&&lost&&<p role="alert">No fresh camera frames. Check the camera before arming.</p>}
        {preview&&!armed&&!directional&&<label>Area size<input type="range" min="16" max="82" value={Math.round(zone.width*100)} onChange={e=>move(zone.x+zone.width/2,zone.y+zone.height/2,Number(e.target.value)/100)}/></label>}
        {!armed&&<label className="sound-toggle"><input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/> Play local alarm</label>}
        {!armed&&preview&&continuous&&input.kind==='device'&&<label className="sound-toggle"><input type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> Keep watching in the Windows tray</label>}
        {(preview||armed)&&<form onSubmit={e=>{e.preventDefault();void toggle();}}>
          <label>{armed?'Enter watch PIN':'Set a six-digit disarm PIN'}<input autoComplete="off" inputMode="numeric" type="password" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))}/></label>
          <button className="primary" disabled={busy||!online||pin.length!==6||(!armed&&(lost||directional&&!validGate(gate)))}>{armed?'Disarm watch':'Arm watch'}</button>
          {armed&&showing==='door'&&!remote&&!alarm&&!failed&&!watch.allowUntil&&!expected&&
            <button className="allow-visitor" type="button" disabled={busy||!online||pin.length!==6} onClick={admit}>Allow one visitor</button>}
        </form>}
        {warning&&<p role="alert">{warning}</p>}
        {pulseFailed&&<p role="alert">Watch server unavailable. Check the resident window.</p>}
        <small>{tray||keep?'Keep the laptop awake and still. The camera stays on after closing both windows. Exiting from the tray stops monitoring.':remote?'Keep both devices awake and connected. Disarm before disconnecting.':'Keep this window visible and the laptop awake. Closing a foreground camera stops monitoring.'} Changes in light or camera position can trigger alerts. No emergency calls are made.</small>
      </section>}
    </div>
    {(!setup||watch.events.length>0)&&<section className="guard-history"><h2>Recent watch events</h2>
      {!watch.events.length&&<p>Arming, alerts and interruptions will appear here.</p>}
      {watch.events.map(event=><div key={event.observation?.eventId??event.id+event.kind}><b>{watchLabels[event.kind]}</b>
        <span>{event.source==='phone'?'Android · ':''}{modeNames[event.mode]}{event.percent?' · '+event.percent+'% changed':''}
          {event.observation?.direction==='inward'?' · Track '+event.observation.trackId+' crossed inward and stayed inside':''}</span>
        <time>{new Date(event.at).toLocaleString()}</time></div>)}
    </section>}
  </main>;
}
