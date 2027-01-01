import React,{useEffect,useRef,useState} from 'react';
import {watchLabels,modeNames,type WatchState} from '@relay/core';
import {Icon} from './HomeTour';
import {HouseView} from './HouseView';
import './security.css';
import {Safety} from './Safety';
import {BrowserAccess} from './BrowserAccess';
import {describeEvent} from '../../../packages/core/src/incident-review';
const ClipReview=React.lazy(()=>import('../home/ClipReview').then(m=>({default:m.ClipReview})));

type Action='status'|'simulation'|'pair'|'pairPrivate'|'forget'|'test'|'night'|'stop'|'cancel';
type Report={start:number;last:number;polls:number;gaps:number;maxGapMs:number;state:'running'|'interrupted'|'stopped'|'complete'};
type Connection={
  enabled:boolean;reconnecting?:boolean;phonePreview?:{bitmap?:string};
  pair?:{ip:string;code:string;fingerprint:string;until:number};
  health?:{paired:boolean;online:boolean;last:number;overlay?:boolean;checks:boolean;night:Report|null;saveError:boolean;
    test:'idle'|'waiting'|'expired'|'confirmed';delay:number|null};
};
type Desktop=(action:Action)=>Promise<Connection>;
export const desktop=(window as Window&{relayHome?:Desktop}).relayHome;

type Sheet='consent'|'code'|'manage'|'forget'|'night'|'stop';
const seconds=(ms:number)=>Math.max(0,Math.round(ms/1000));
const duration=(ms:number)=>{
  const minutes=Math.max(0,Math.floor(ms/60000));
  return minutes>=60?Math.floor(minutes/60)+' h '+minutes%60+' min':minutes?minutes+' min':seconds(ms)+' s';
};
const nightTitles={running:'Overnight check',complete:'8 hours complete',stopped:'Check stopped',interrupted:'Check interrupted'};

function NightSummary({night}:{night:Report}){
  const active=night.state==='running';
  const elapsed=Math.max(0,night.last-night.start);
  const gap=active?Math.max(0,Date.now()-night.last):0;
  const longest=Math.max(gap,night.maxGapMs);
  return <div className="night-report">
    <strong>{nightTitles[night.state]}</strong>
    <progress aria-label="Phone check progress" value={Math.min(elapsed,28800000)} max={28800000}/>
    <p>{duration(elapsed)} of 8 h · {night.polls.toLocaleString()} check-ins</p>
    <p>Longest gap {(longest/1000).toFixed(1)} s · {night.gaps+(gap>15000?1:0)} over 15 s</p>
    {active&&<p>{longest>15000?'A gap over 15 seconds prevents a full pass.':'Keep both devices powered and the laptop open.'}</p>}
    <small>Started {new Date(night.start).toLocaleString()}</small>
  </div>;
}
function Activity({events,full,more}:{events:WatchState['events'];full:boolean;more:()=>void}){
  const [review,select]=useState<{sequence:WatchState['events'];step:number}>();
  const event=review?.sequence[review.step];
  const [category,filter]=useState<'all'|'alerts'|'family'>('all');
  const isAlert=(event:WatchState['events'][number])=>!['armed','disarmed','expected','familySeen','recovered'].includes(event.kind);
  const list=!full?events.slice(0,1):category==='alerts'?events.filter(isAlert):
    category==='family'?events.filter(e=>e.kind==='familySeen'):events;
  return <section className="security-log" aria-label="Camera history">
    <div className="log-title">
      {full?<h1>Activity</h1>:<h2>Recent activity</h2>}
      {full?<div className="rh-tabs" aria-label="Filter events">
        <button aria-pressed={category==='all'} onClick={()=>filter('all')}>All</button>
        <button aria-pressed={category==='alerts'} onClick={()=>filter('alerts')}>Alerts</button>
        <button aria-pressed={category==='family'} onClick={()=>filter('family')}>Family</button>
      </div>:events.length>1&&<button className="text-action" onClick={more}>View all <Icon name="arrow" size={16}/></button>}
    </div>
    {full&&events.length>0&&<div className="rh-safety">
      {!review?<button className="text-action" onClick={()=>select({sequence:events.slice().reverse(),step:0})}>Walk through camera activity <Icon name="arrow" size={16}/></button>:event&&<>
        <strong>Real watch history · {review.step+1} of {review.sequence.length}</strong>
        <p>Recent events across all watches, oldest first. Images and names stay hidden.</p>
        <progress value={review.step+1} max={review.sequence.length} aria-label="Review progress"/>
        <div aria-live="polite" className="safety-body">
          <b>{watchLabels[event.kind]}</b>
          <p>{event.source==='phone'?'Android':'Windows'} · {modeNames[event.mode]} · {new Date(event.at).toLocaleString()}</p>
          <p>{describeEvent(event.kind).reason}</p><p>{describeEvent(event.kind).policy}</p>
        </div>
        <div className="safety-row">
          <button disabled={!review.step} onClick={()=>select({...review,step:review.step-1})}>Previous</button>
          <button disabled={review.step+1===review.sequence.length} onClick={()=>select({...review,step:review.step+1})}>Next</button>
          <button onClick={()=>select(undefined)}>End review</button>
        </div>
      </>}
    </div>}
    <div className="event-list">
      {!list.length&&<div className="event-row">
        <span className="rh-symbol"><Icon name="clock" size={22}/></span>
        <div><strong>{full&&category==='alerts'?'No camera alerts':full&&category==='family'?'No family matches':'No activity yet'}</strong>
          <p>{full&&category==='family'?'Matching is optional. Names stay out of history.':full&&category==='alerts'?'Switch to All to see when monitoring started and stopped.':'When you start a watch, its events will appear here.'}</p></div>
      </div>}
      {list.map(e=><div className="event-row" key={e.observation?.eventId??e.id+e.kind+e.at}>
        <span className={'rh-symbol'+(isAlert(e)?' attention':'')}><Icon name={isAlert(e)?'alert':e.source==='phone'?'phone':'laptop'} size={22}/></span>
        <div><strong>{watchLabels[e.kind]}</strong><p>{e.observation?.sourceId==='laptop-wifi'?'Wi-Fi phone':e.observation?.sourceId==='laptop-rtsp'?'Network camera':e.source==='phone'?'Android':'Laptop'} · {modeNames[e.mode]}</p></div>
        <time dateTime={e.at}>{new Date(e.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'medium'})}</time>
      </div>)}
    </div>
  </section>;
}

export function PhonePreview({bitmap}:{bitmap?:string}){
  return <section className="sharing-preview">
    <div><small>Wi-Fi camera · Disarmed</small><h1>Phone preview</h1>
    <p>Choose Whole frame motion or another watch on the phone, then arm it there. Keep the phone awake.</p></div>
    {bitmap?<img alt="Phone camera preview" src={'data:image/bmp;base64,'+bitmap}/>:<p>Waiting for fresh video…</p>}
  </section>;
}

export function SecurityHome({camera,simulate,toggle,dark,watch,online,token}:{
  token:string;
  camera:()=>void;simulate:()=>void;toggle:()=>void;dark:boolean;watch:WatchState;online:boolean;
}){
  const [state,setState]=useState<Connection>(),[busy,working]=useState(false);
  const [sheet,setSheet]=useState<Sheet|null>(null);
  const [activity,viewActivity]=useState(false);
  const [review,showReview]=useState(false);
  const [problem,error]=useState(''),[unavailable,setUnavailable]=useState(false);
  const seq=useRef(0),dialog=useRef<HTMLDialogElement>(null);
  const h=state?.health,pair=state?.pair,night=h?.night,checking=night?.state==='running';
  const linked=h?.online;
  const canPair=!!state&&online&&!busy;
  const modal=sheet!==null;
  useEffect(()=>{
    const element=dialog.current!;
    if(modal)element.showModal();else element.close();
    return ()=>element.close();
  },[modal]);
  useEffect(()=>{
    if(!desktop)return;
    let live=true,reading=false;
    const read=async()=>{
      if(reading)return;
      reading=true;
      const at=seq.current;
      try{
        const data=await desktop!('status');
        if(live&&at===seq.current){setState(data);setUnavailable(false);}
      }catch{if(live&&at===seq.current){setState(undefined);setUnavailable(true);}}
      finally{reading=false;}
    };
    void read();
    const timer=setInterval(read,state?.phonePreview?200:1200);
    return ()=>{live=false;clearInterval(timer);};
  },[!!state?.phonePreview]);
  function open(next:Sheet|null){error('');setSheet(next);}
  async function run(action:Action,next:Sheet|null=null){
    working(true);error('');++seq.current;
    try{
      const result=await desktop!(action);
      setState(result);setUnavailable(false);setSheet(next);
      if(action==='simulation')simulate();
    }catch{error(action==='pairPrivate'?'No available Tailscale connection. Connect both devices to your private network and try again.':action==='pair'?'Could not start pairing. Check your home Wi-Fi and try again.':'Could not complete this step. Check the connection and try again.');}
    finally{working(false);++seq.current;}
  }
  const phoneTitle=unavailable?'Status unavailable':pair?'Pairing in progress':state?.reconnecting?'Reconnecting to Wi-Fi':linked?'Phone connected':h?.paired?'Phone offline':'Phone alerts';
  const phoneText=unavailable?'Reopen Relay Home':pair?'View pairing code':checking?'Overnight check · '+duration(night.last-night.start):linked?'Manage alerts':h?.paired?'Check connection':'Pair Android';
  const step=sheet==='code'&&!pair&&h?.paired?'manage':sheet;
  const close=()=>{if(!busy)open(null);};
  const switchTab=(activity:boolean)=>{showReview(false);viewActivity(activity);window.scrollTo(0,0);};
  return <div className="security-shell">
    <header>
      <strong className="wordmark"><svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M4 14 16 4l12 10v12H4Z"/><circle cx="16" cy="18" r="3.4" fill="currentColor" /></svg>Relay Home</strong>
      <nav className="rh-tabs" aria-label="Security">
        <button aria-pressed={!activity} onClick={()=>switchTab(false)}><Icon name="home" size={17}/>Home</button>
        <button aria-pressed={activity} onClick={()=>switchTab(true)}><Icon name="activity" size={18}/>Activity</button>
      </nav>
      <div className="rh-tools">
        <span className={'rh-online'+(online?'':' down')}>{online?'Laptop online':'Connection lost'}</span>
        <button onClick={toggle} aria-label={dark?'Use light theme':'Use dark theme'}><Icon name={dark?'sun':'moon'}/></button>
      </div>
    </header>
    <main className="security-home">
      {review&&!activity?<><button className="text-action" onClick={()=>showReview(false)}>Back to security home</button>
        <React.Suspense fallback={<p>Opening video test…</p>}><ClipReview token={token} connected={online}/></React.Suspense></>:<>
      <Safety/>
      {!activity&&<>
        {state?.phonePreview?<PhonePreview bitmap={online?state.phonePreview.bitmap:undefined}/>:<section className="camera-action">
          <HouseView/>
          <div className="security-content">
            <div className="eyebrow">Home security</div>
            <h1>{online?'Camera off':'Status unavailable'}</h1>
            <p>{online?'Watch a door, window or valuable with an installed camera, laptop or phone.':'Reopen Relay Home to reconnect to the laptop.'}</p>
            <button disabled={!online||busy} onClick={camera}>Set up camera <Icon name="arrow"/></button>
          </div>
        </section>}
        <div className="home-choices">
          <button className="home-choice" aria-label="Test recorded CCTV" onClick={()=>{showReview(true);window.scrollTo(0,0);}}>
            <span className="rh-symbol practice"><Icon name="play" size={25}/></span>
            <span><strong>Test recorded CCTV</strong><span>Choose a video and review test alerts</span></span><Icon name="chevron"/>
          </button>
          <button className="home-choice" disabled={!canPair}
            aria-label={pair?'View pairing code':h?.paired?'Manage phone alerts':'Pair Android'}
            onClick={()=>open(pair?'code':h?.paired?'manage':'consent')}>
            <span className={'rh-symbol'+(h?.paired&&!linked?' attention':'')}><Icon name="phone" size={25}/></span>
            <span><strong>{phoneTitle}</strong><span>{phoneText}</span></span><Icon name="chevron"/>
          </button>
          <button className="home-choice" disabled={!online||busy} onClick={()=>run('simulation')} aria-label="Open simulation">
            <span className="rh-symbol practice"><Icon name="cube" size={25}/></span>
            <span><strong>Open simulation</strong><span>3D home and emergency drills</span></span><Icon name="chevron"/>
          </button>
        </div>
        {problem&&!modal&&<p role="alert">{problem}</p>}
      </>}
      <Activity key={String(activity)} events={watch.events} full={activity} more={()=>switchTab(true)}/>
      <BrowserAccess token={token}/>
      </>}
    </main>
    <dialog className="phone-sheet" ref={dialog} aria-labelledby="phone-heading" onCancel={e=>{e.preventDefault();close();}}>
      <div className="phone-top"><span className="rh-symbol"><Icon name="phone" size={23}/></span>
        <button onClick={close} disabled={busy} aria-label="Close"><Icon name="close"/></button></div>
      {unavailable?<><h2 id="phone-heading">Connection lost</h2><p>Reopen Relay Home from your desktop to reconnect.</p></>:
      step==='consent'?<>
        <h2 id="phone-heading">Pair Android</h2>
        <p>Connect both devices to the same trusted Wi-Fi. On your phone, open Relay Home and tap <b>Pair over Wi-Fi</b>.</p>
        <p>Windows remembers this network address.{h?.paired?' Pairing another phone replaces the current one.':''}</p>
        <div className="security-buttons"><button disabled={!canPair} className="go" onClick={()=>run('pair','code')}>Show pairing code</button>
          <button disabled={busy} onClick={close}>Cancel</button></div>
        <details className="private-route"><summary>Get alerts away from home</summary>
          <p>Already use Tailscale? Connect the laptop and phone to the same private network. Keep both apps connected. This replaces the Wi-Fi route and needs a fresh pairing. No public camera link.</p>
          <button className="text-action" disabled={!canPair||checking} onClick={()=>run('pairPrivate','code')}>Pair through Tailscale</button>
        </details>
        {state?.enabled&&<button className="text-action" disabled={busy} onClick={()=>open('forget')}>Disable connection</button>}
      </>:step==='code'?pair?<>
        <h2 id="phone-heading">Pair your phone</h2>
        <p>Enter the address in Relay Home, then tap <b>Check laptop</b>.</p>
        <div className="pair-values"><span>Laptop IP address</span><b>{pair.ip}</b>
          <span>Identity · match all six groups</span><code>{pair.fingerprint.match(/.{4}/g)?.join(' ')}</code>
          <span>{h?.overlay?'Private VPN':'Wi-Fi'} code · expires in {seconds(pair.until-Date.now())} s</span><b>{pair.code}</b></div>
        <p>Only enter the code if the identities match.</p>
        <button className="text-action" disabled={busy} onClick={()=>h?.paired?run('cancel','manage'):open('forget')}>Stop pairing</button>
      </>:<>
        <h2 id="phone-heading">Pairing code expired</h2><p>Use a fresh code and check all six groups again.</p>
        <button className="go" disabled={!canPair} onClick={()=>run(h?.overlay?'pairPrivate':'pair','code')}>Show pairing code</button>
      </>:step==='manage'?<>
        <h2 id="phone-heading">{phoneTitle}</h2>
        <p>{h?.overlay?'Private route · Keep Tailscale active on both devices.':linked?'Lock your phone and send a test alert to check notifications.':'On your phone, open Wi-Fi alerts. Make sure alerts are on and both devices use the same Wi-Fi.'}</p>
        {h?.last?<small>Last check-in {new Date(h.last).toLocaleTimeString()}</small>:null}
        <div className="security-buttons">
          {linked&&h?.checks?<button disabled={busy||h.test==='waiting'} className="go" onClick={()=>run('test','manage')}>{h.test==='waiting'?'Waiting for phone…':'Send test alert'}</button>:
            <button className="go" disabled={!canPair} onClick={()=>open('consent')}>Pair Android</button>}
          {linked&&!h?.checks&&<small>Update the Android app for test alerts.</small>}
          {linked&&!checking&&<button disabled={busy} onClick={()=>open('night')}>Overnight check</button>}
          {checking&&<button disabled={busy} onClick={()=>open('stop')}>Stop check</button>}
        </div>
        {h?.test==='confirmed'&&<p role="status">Last test confirmed by Android in {((h.delay??0)/1000).toFixed(1)} s.</p>}
        {h?.test==='expired'&&<p role="alert">No confirmation. Check phone notification permissions.</p>}
        {night&&<NightSummary night={night}/>}
        {h?.saveError&&<p role="alert">Unable to save the connection report.</p>}
        {linked&&h?.checks&&<button className="text-action" disabled={busy||checking} onClick={()=>open('consent')}>Change connection</button>}
        <button className="text-action" disabled={busy} onClick={()=>open('forget')}>Disable connection</button>
      </>:step&&<>
        <h2 id="phone-heading">{step==='night'?'Check for 8 hours?':step==='stop'?'Stop this check?':h?.paired?'Disconnect phone?':'Stop pairing?'}</h2>
        <p>{step==='night'?'Keep both devices powered and the lid open. Windows will request to stay awake and count phone check-ins. The camera stays off.':step==='stop'?'This ends the overnight check. Phone alerts will stay on.':h?.paired?'This removes the paired phone and turns off Wi-Fi alerts. You’ll need to pair again.':'This closes the laptop connection and cancels any active code.'}</p>
        {step==='night'&&night&&<p>Starting a new check replaces the last report.</p>}
        <div className="security-buttons"><button disabled={busy} className="go" onClick={()=>run(step,step==='forget'?null:'manage')}>{step==='night'?'Start check':step==='stop'?'Stop check':'Disconnect'}</button>
          <button disabled={busy} onClick={()=>open(pair?'code':h?.paired?'manage':'consent')}>Cancel</button></div>
      </>}
      {problem&&<p role="alert">{problem}</p>}
    </dialog>
  </div>;
}
