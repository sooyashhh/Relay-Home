import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {HomeData,PowerMode} from '../../../packages/core/src/home';
import {isWholeFrame,modeNames,watchLabels,type WatchIncident} from '../../../packages/core/src/watch';
import {describeEvent} from '../../../packages/core/src/incident-review';
import {cameraCoverage,defaultGate,validGate} from '../../../packages/core/src/gate';
import {GateEditor,GateTools} from '../src/GateEditor';
import {Area,usePhoneCamera} from './PhoneCamera';
import {ScanInvite} from './ScanInvite';
import {Lab} from './Lab';
import './style.css';

const Recorded=React.lazy(()=>import('./Recorded'));
const Practice=React.lazy(()=>import('./Practice'));
const paths={
  Focus:'M3 9V4h5M16 4h5v5m0 6v5h-5M8 20H3v-5M8 12h8',
  Home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM9 21v-7h6v7',
  Activity:'M2 12h5l3-8 4 16 3-8h5',
  Hub:'M4 4h16v7H4zM4 14h16v6H4zM7 7.5h1M7 17h1',
  Lab:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  Entry:'M4 21h16M6 21V3h12v18M3 12h10m-3-3 3 3-3 3',
  Shield:'M12 2 21 6v6q-1 7-9 10-8-3-9-10V6ZM8 12l3 3 5-6',
  Video:'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  Arrow:'M9 6l6 6-6 6',Close:'M6 6l12 12M18 6 6 18',
  Power:'M13 2 4 14h7l-1 8 10-13h-8z',SOS:'M12 8v5m0 3v.2M12 2 1 21h22z'
};
function Icon({name}:{name:keyof typeof paths}){
  return <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true"><path d={paths[name]}/></svg>;
}
const supply:Record<PowerMode,string>={ac:'AC connected',battery:'On battery',unknown:'Power unknown'};
const tabs=['Home','Activity','Hub','Lab'] as const;
const time=(value:string|number)=>new Date(value).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const title=(item:Pick<WatchIncident,'kind'>)=>item.kind?watchLabels[item.kind]:'Earlier camera alert';
type Item=HomeData['incidents'][number];
type Sheet='sos'|'arm'|'disarm'|'logout'|string;
let qrOnly=false;
async function api(body:object){
  const response=await fetch('/home/api',{method:'POST',headers:{'Content-Type':'application/json','X-Relay-Home':'1'},
    body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(5000)});
  qrOnly=response.headers.get('X-Relay-Pairing')==='qr';
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error),{status:response.status});
  return result;
}
function Brand(){return <strong className="brand"><img src="/home/icon-192.png" width="32" height="32" alt=""/>Relay Home</strong>;}
const invitation=/^#join=([a-f0-9]{64})$/.exec(location.hash)?.[1];
if(invitation)history.replaceState(null,'',location.pathname);
function App(){
  const [aspect,setAspect]=useState(1);
  const [editing,editZone]=useState(false);
  const [clearView,setClearView]=useState(false);
  const [tool,pickTool]=useState<Tool>('electrical');
  const [approval,setApproval]=useState(invitation?'Connecting…':'');
  const [tab,choose]=useState<typeof tabs[number]>('Home'),[sheet,open]=useState<Sheet>('');
  const [data,set]=useState<HomeData>(),[phase,change]=useState<'loading'|'pair'|'online'|'offline'>('loading');
  const [error,warn]=useState(''),[busy,wait]=useState(false),[gate,edit]=useState(defaultGate);
  const disarmTarget=useRef<string|null>(null);
  const [notice,notify]=useState(''),[sound,ring]=useState(true);
  const dialog=useRef<HTMLDialogElement>(null),generation=useRef(0),seen=useRef(new Set<string>());
  const scan=useRef<(nonce:string)=>void>(()=>{});
  const refresh=useRef<()=>void>(()=>{}),last=useRef(0);
  const monitoring=useRef(tab==='Home');
  useEffect(()=>{monitoring.current=tab==='Home';},[tab]);
  const camera=usePhoneCamera(api,!!data?.canPublish);
  const localPreview=useRef(false);
  localPreview.current=camera.local;
  const noticeButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(notice.startsWith('SOS requested'))noticeButton.current?.scrollIntoView({block:'nearest'});},[notice]);
  useEffect(()=>{
    if(camera.stream||camera.error)notify(old=>old==='Phone connected'?'':old);
  },[camera.stream,camera.error]);
  const online=phase==='online',offline=phase==='offline';
  function close(){open('');warn('');}
  useEffect(()=>{
    let active=true,joining=false,timer:number,after=0,image='';
    function stale(){
      generation.current++;after=0;image='';change('offline');close();
      set(old=>old?{...old,frame:undefined}:undefined);
    }
    async function poll(){
      if(joining)return;
      clearTimeout(timer);
      const token=++generation.current;
      let interval=1100;
      try{
        const result:HomeData=await api({action:'read',after,...(localPreview.current?{localPreview:true}:{})});
        if(!active||token!==generation.current)return;
        if(!result.frame?.ready||localPreview.current&&result.frame.mine){image='';after=0;}
        else if(result.frame.bitmap){image=result.frame.bitmap;after=result.frame.seq;}
        if(result.frame)result.frame.bitmap=image;
        // A continuation can last just 600 ms. Sample the visible live view
        // at phone cadence, without overlapping requests or caching frames.
        const saving=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData;
        if(result.frame?.phone&&!localPreview.current&&!saving&&monitoring.current)interval=180;
        else if(result.frame?.phone||monitoring.current&&result.frame?.ready&&!saving)interval=350;
        last.current=Date.now();set(result);change('online');
        if(document.visibilityState==='visible'){
          for(const i of result.incidents.slice(0,8)){
            if(seen.current.has(i.incidentId)||i.sourceKind!=='live'||i.deliveryAttempts.some(a=>a.channel==='home'&&a.result==='received'))continue;
            seen.current.add(i.incidentId);
            void api({action:'receipt',id:i.incidentId}).catch(()=>seen.current.delete(i.incidentId));
          }
        }
      }catch(e){
        if(!active||token!==generation.current)return;
        if((e as {status?:number}).status===401){notify('');set(undefined);change('pair');after=0;image='';open('');return;}
        stale();
      }
      if(active)timer=window.setTimeout(poll,document.hidden?6000:interval);
    }
    const resume=()=>{if(!document.hidden){stale();void poll();}};
    const disconnect=()=>{stale();clearTimeout(timer);timer=window.setTimeout(poll,1200);};
    refresh.current=()=>void poll();
    window.addEventListener('online',resume);window.addEventListener('offline',disconnect);
    document.addEventListener('visibilitychange',resume);
    async function join(nonce:string){
      if(joining)return;
      joining=true;clearTimeout(timer);generation.current++;
      const proof=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
      const deadline=Date.now()+90000;
      let claimed=false;
      while(active&&Date.now()<deadline){
        try{
          const reply=await api(claimed?{action:'collect',proof}:{action:'join',nonce,proof});
          if(!active)return;
          if(reply.ok){joining=false;setApproval('');notify('Phone connected');void poll();return;}
          claimed=true;setApproval(reply.digits);
        }catch(e){
          if((e as {status?:number}).status)break;
          setApproval('Reconnecting…');
        }
        await new Promise(resolve=>setTimeout(resolve,950));
      }
      if(!active)return;
      joining=false;setApproval('');warn('Connection ended. Ask the laptop to show a new QR code, then scan again.');void poll();
    }
    scan.current=nonce=>{setApproval('Connecting…');warn('');void join(nonce);};
    if(invitation)void join(invitation);else void poll();
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener('online',resume);window.removeEventListener('offline',disconnect);document.removeEventListener('visibilitychange',resume);};
  },[]);
  useEffect(()=>{if(sheet)dialog.current?.showModal();else dialog.current?.close();},[sheet]);
  async function act(body:object,message:string){
    if(busy)return;
    if(phase!=='pair'&&(!online||Date.now()-last.current>5000)){warn('Wait for a fresh hub update.');refresh.current();return;}
    wait(true);warn('');
    try{
      const result=await api(body);close();notify(result.delivery?message+' · '+result.delivery:message);
      if('action' in body&&body.action==='logout'){set(undefined);change('pair');choose('Home');notify('');}
      refresh.current();
    }catch(e){
      warn((e as {status?:number}).status?(e as Error).message:'Could not confirm this action. Check the hub before trying again.');
    }finally{wait(false);}
  }
  const watch=data?.watch,armed=!!watch?.id,f=data?.frame;
  const own=!!f?.mine&&!!camera.stream;
  const whole=f?.phone&&(armed?isWholeFrame(f.zone):own&&camera.whole);
  const directed=f?.phone?(armed?watch?.directional:own&&camera.directional):true;
  const alarm=watch?.alarm,ack=watch?.response?.phase==='acknowledged';
  const active=data?.incidents.find(i=>i.incidentId===watch?.response?.incidentId);
  const selected=data?.incidents.find(i=>i.incidentId===sheet);
  useEffect(()=>{
    if(sheet==='disarm'&&watch?.id!==disarmTarget.current){
      open('');notify('The watch changed. Review it before disarming.');
    }
    if(sheet==='visitor'&&(!own||watch?.id!==disarmTarget.current))open('');
    if(sheet==='arm'&&(armed||!f?.ready||f.phone&&!own||!f.phone&&!f.healthy)){
      open('');notify('Camera status changed. Review it before arming.');
    }
  },[sheet,watch?.id,armed,f?.healthy,f?.ready,f?.phone,own]);
  useEffect(()=>{
    document.querySelector('.shell')?.scrollTo(0,0);
    window.scrollTo(0,0);
  },[tab]);
  const local=own&&camera.local;
  const video=online&&f?.ready&&(local||!!f.bitmap);
  useEffect(()=>{if(!video||tab!=='Home'||alarm)setClearView(false);},[video,tab,alarm]);
  useEffect(()=>{if(!video||armed||!directed||tab!=='Home')editZone(false);},[armed,video,directed,tab]);
  const tentative=!!(video&&!local&&directed&&f?.tentative?.length);
  const coverage=cameraCoverage(f?.points.length??0,!!f?.healthy,f?.limited);
  const status=offline?'Hub offline':watch?.feedLost?'Camera offline':alarm?ack?'Acknowledged':alarm==='intrusion'?'Entry detected':'Check camera':armed?'Armed':'Disarmed';
  const pairing=phase==='pair'||!data&&tab!=='Lab';
  function activity(rows:Item[]){
    return <section className="panel activity">
      <div className="spread"><h2>{tab==='Home'?'Recent activity':'Incidents'}</h2>{tab==='Home'&&<button className="link" onClick={()=>choose('Activity')}>See all</button>}</div>
      {!rows.length&&<p>No camera incidents recorded.</p>}
      {rows.map(i=><button className="row" key={i.incidentId} onClick={()=>open(i.incidentId)}>
        <span className={'symbol '+(i.acknowledgedAt?'mint':i.severity==='high'?'urgent':'lav')}><Icon name={i.acknowledgedAt?'Shield':i.severity==='high'?'Entry':'Video'}/></span>
        <span><b>{title(i)}</b><small>{i.sourceKind==='replay'?'Replay · ':''}{i.acknowledgedAt?'Acknowledged':i.relatedIncidentId?'Linked to entry':i.severity==='fault'?'Camera fault':'Review'}{i.createdAt?' · '+time(i.createdAt):''}</small></span>
        <Icon name="Arrow"/></button>)}
    </section>;
  }
  if(approval)return <div className="shell pairing"><header><Brand/></header><main className="welcome panel">
    <span className="symbol"><Icon name="Shield"/></span>
    <h1>Approve on your laptop</h1><h2 className="match-code" role="status">{approval}</h2>
    <p>{/^\d{6}$/.test(approval)?'Choose Approve device on the laptop only if both numbers match. Keep this screen open.':'Keep both devices on the same Wi-Fi. Waiting for the laptop…'}</p>
    <button onClick={()=>location.reload()}>Cancel</button></main></div>;
  return <div className={'shell'+(pairing?' pairing':' connected')+(tab==='Home'&&data?' monitoring':'')+(alarm&&!ack?' critical':'')}>
    {data?.canPublish&&camera.source}
    {tab==='Home'&&video&&!local&&!clearView&&<div aria-hidden="true" className="live-backdrop" style={{backgroundImage:'url(data:image/bmp;base64,'+f!.bitmap+')'}}/>}
    <header><Brand/>{data&&<button className="sos" disabled={!online} onClick={()=>open('sos')}><Icon name="SOS"/> SOS</button>}</header>
    {camera.stream&&<div className="camera-on"><span><i className="dot"/> {armed?'Camera on · Stopping triggers a fault':'Camera on · Keep this screen open'}</span>{camera.stop}</div>}
    {camera.error&&<p role="alert" className={armed?'urgent':'amber'}>{camera.error}</p>}
    {offline&&<div role="alert" className="banner">Hub offline · {last.current?'Last update '+time(last.current):'Waiting to reconnect'}. Live controls paused.</div>}
    {notice&&online&&<button ref={noticeButton} className="banner" aria-live="polite" onClick={()=>notify('')}>{notice} <Icon name="Close"/></button>}
    {tab!=='Home'&&online&&alarm&&active&&<button className="banner" onClick={()=>open(active.incidentId)}>{active.sourceKind==='live'?'Live alert':'Replay'} · {title(active)} <Icon name="Arrow"/></button>}
    {error&&!sheet&&<p role="alert">{error}</p>}
    {pairing?<main className="welcome panel">
      <span className="symbol"><Icon name="Shield"/></span>
      <h1>{offline?'Hub offline':phase==='loading'?'Checking the hub…':'Connect your home'}</h1>
      {phase==='pair'&&qrOnly&&<><p>On the laptop, open <b>Home app & browser access</b> and choose <b>Show QR code</b>.</p>
        <ScanInvite join={scan.current}/>
        <details className="pair-help"><summary>Having trouble connecting?</summary>
          <p>Use the same trusted Wi-Fi. Request a fresh code if the last one expired. If the camera is blocked, allow camera access in your browser settings.</p>
          <p>For a certificate warning, stop and follow the first-time setup on your laptop. Approve only matching numbers.</p>
        </details></>}
      {phase==='pair'&&!qrOnly&&<form onSubmit={e=>{
        e.preventDefault();const code=new FormData(e.currentTarget).get('code');e.currentTarget.reset();void act({action:'pair',code},'Browser connected');
      }}><p>On the laptop, open <b>Home app & browser access</b> and choose <b>Show browser code</b>.</p>
      <label>Six-digit browser code<input name="code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required/></label>
      <button className="main-action" disabled={busy}>Connect to hub</button></form>}
      {offline&&<><button onClick={()=>refresh.current()}>Retry connection</button><button onClick={()=>choose('Lab')}>Open offline lab</button></>}
      {!qrOnly&&<small>On a phone, scan the QR code from your laptop with the Camera app. Stay on the same network. If the link expired, request a new one.</small>}
      <small className="project-name">Smart Home Security and Emergency Alert System</small>
    </main>:<main>
    {tab==='Home'&&data&&watch&&<>
      <div className="section-title protection"><div className="eyeline"><span className={'dot '+(online?'':'down')}/>{online?'Hub online':'Last known state'}{f?.fixture||watch.events[0]?.observation?.sourceKind==='replay'?' · Test replay':''}</div>
        <h1 key={status} aria-live="polite">{status}</h1><p>{offline?'Reconnect before taking action.':armed?whole?'Watching for motion across the whole frame.':watch.directional?'Watching for inward crossings':modeNames[watch.mode]+' watch is active.':video?f?.phone?own?'Choose what to protect, then arm the watch.':'Set up the watch on the camera phone.':'Check the entrance and arm when ready.':'Monitoring is off.'}</p></div>
      {alarm&&active&&<button className="banner" onClick={()=>open(active.incidentId)}>{title(active)} · Review <Icon name="Arrow"/></button>}
      <div className={'monitor-grid'+(video?' streaming':' standby')+(clearView?' clear-view':'')+(editing?' editing':'')}>
      <section className="camera">
        {video&&own&&!armed&&camera.selector}
        <div className="camera-stage" style={video?{'--frame-ratio':aspect} as React.CSSProperties:undefined}>
        <div className="spread camera-heading"><h2><Icon name="Video"/>{f?.phone?'Phone camera':watch.input==='rtsp'||f?.connected?'Entrance camera':armed?modeNames[watch.mode]+' camera':'Camera'}</h2>
          <span className="badge">{!online?'Offline':video?f?.healthy?coverage.warning?'Crowded view':'Video ready':'Analysis paused':armed?watch.feedLost?'Interrupted':'Events only':'Standby'}</span>
          {video&&<button className="focus-toggle" aria-label={clearView?'Show camera overlays':'Hide camera overlays'} aria-pressed={clearView}
            onClick={()=>setClearView(!clearView)} title={clearView?'Show overlays':'View clear footage'}><Icon name="Focus"/></button>}</div>
        {video&&coverage.warning&&<small role="status" className="coverage-note">{coverage.warning}</small>}
        {video?<div className={'picture'+(armed||!directed||clearView||!editing?' locked':'')}>{local?camera.view:<img onLoad={e=>{const img=e.currentTarget;setAspect(img.naturalWidth/img.naturalHeight);}} alt={f?.phone?'Live phone camera':'Current entrance camera frame'} src={'data:image/bmp;base64,'+f!.bitmap}/>}
          {!clearView&&(directed?<GateEditor gate={f?.gate??gate} change={edit} locked={armed||!editing} points={local?[]:f?.points} tentative={local?[]:f?.tentative}/>:
            f?.phone&&!whole&&(armed||own)&&<Area zone={f.zone??camera.zone} move={armed?undefined:camera.move}/>)}</div>:
          data.canPublish&&!camera.stream&&online&&(!armed&&!f?.connected||f?.mine)?
            <div className="phone-launch"><div className="symbol"><Icon name="Video"/></div>
            <h2>{f?.mine?'Resume sharing':'Watch from this phone'}</h2>{camera.launch(!!f?.mine,online)}</div>:
          <div className="no-video"><Icon name="Video"/><b>{offline?'Video unavailable':camera.stream?'Waiting for fresh frames':watch.feedLost?'Camera disconnected':armed?'Private camera':'No camera streaming'}</b>
            <small>{camera.stream?'Keep this tab open.':armed?'Check the source device for video.':'On Windows choose Set up camera, then select a webcam or recorder.'}</small></div>}
        {video&&<div className="frame-readout">
          <small className={tentative&&!clearView?'uncertain-key':''}>{coverage.warning?'Detection limit reached':tentative&&!f?.points.length?'No confirmed person':coverage.label}
            {tentative&&!clearView&&<span> · Uncertain track</span>}</small><small>{local?'Local view · Hub':'Frame'} · {time(f!.frameAt)}</small></div>}
        </div>
        <div className="control-deck">
        {video&&<>
          {clearView&&<button onClick={()=>setClearView(false)}>Restore camera overlays</button>}
          {f?.healthy&&f.phone&&f.detail&&f.detail!=='No person detected'&&<small>{f.detail}</small>}
          {f?.phone&&!own&&!armed&&<small>Only the camera phone can start this watch.</small>}
          {!armed&&(!f?.phone||own)&&<><div className="switcher" role="group" aria-label="Entrance alarm">
            <button aria-pressed={sound} onClick={()=>ring(true)}>Hub siren</button>
            <button aria-pressed={!sound} onClick={()=>ring(false)}>Quiet hub</button></div>
            <button disabled={!online||!f?.healthy||!!directed&&!validGate(gate)} className="main-action" onClick={()=>open('arm')}><Icon name="Shield"/>{directed?'Arm entrance':'Arm watch'}</button>
            {directed&&!clearView&&<button className="edit-zone" aria-pressed={editing} onClick={()=>editZone(!editing)}>
              <Icon name="Entry"/>{editing?'Finish editing':'Edit entrance'}<Icon name="Arrow"/></button>}
            {directed&&!clearView&&editing&&<><GateTools gate={gate} change={edit} locked={false}/>
            <details className="placement"><summary>Check camera placement</summary>
              <p>Include the approach and the floor on both sides of the line. Drag the dots across the doorway and aim the arrow into the shaded area. Watch the foot marker as someone walks through. If they first appear inside, the camera can miss the entry.</p>
            </details></>}</>}</>}
        {video&&!armed&&own&&camera.options}
        {video&&own&&camera.switchView}
        {armed&&own&&watch.mode==='door'&&!alarm&&!watch.feedLost&&<>{watch.allowUntil?<small>One visitor allowed for up to 30 seconds.</small>:
          !watch.events.some(e=>e.id===watch.id&&e.kind==='expected')&&<button onClick={()=>{disarmTarget.current=watch.id;open('visitor');}}>Allow one visitor</button>}</>}
        {armed&&watch.background?<button className="disarm-control" disabled={!online} onClick={()=>{disarmTarget.current=watch.id;open('disarm');}}>Disarm watch</button>:
          armed&&<small>Disarm on the camera device.</small>}
        </div>
      </section>
      <div className="stack health">
        <button className="panel row power" onClick={()=>choose('Hub')}><span className="symbol"><Icon name="Power"/></span><span><b>Windows hub</b><small>{online?supply[data.power.mode]:'Connection lost'}</small></span><Icon name="Arrow"/></button>
        {activity(data.incidents.slice(0,3))}
      </div></div>
    </>}
    {tab==='Activity'&&data&&<><div className="section-title"><h1>Activity</h1><p>Up to 30 recent camera incidents on this hub.</p></div>{activity(data.incidents)}</>}
    {tab==='Hub'&&data&&<><div className="section-title"><h1>Windows hub</h1><p>Local processing · {online?'Online':'Offline'}</p></div>
      <div className="columns"><div className="stack"><section className="panel"><h2>Devices</h2>
        <div className="spread log"><b>Windows hub</b><small>{online?'Connected':'Offline'}</small></div>
        <div className="spread log"><b>{f?.phone||watch?.source==='phone'?'Phone camera':watch?.input==='rtsp'||f?.connected?'Network camera':'Camera'}</b>
          <small>{!online?'Unknown':watch?.feedLost?'Video lost':armed?'Watching':video?'Preview':'Off'}</small></div>
        <p>On Windows choose Set up camera → Network camera or recorder → Find my cameras. Remove a lost phone under Home app & browser access → Authorized devices.</p></section>
        <section className="panel"><h2>Laptop power</h2><h3>{online?supply[data.power.mode]:'Unknown'}</h3>
        <p>This measures the laptop supply only. A charger change cannot establish a household outage.</p>
        {data.power.events.map(e=><div className="spread log" key={e.at}><b>{supply[e.mode]}</b><small>{new Date(e.at).toLocaleString()}</small></div>)}</section></div>
        <section className="panel"><h2>Settings</h2>
        <details className="placement"><summary>Install on iPhone</summary>
        <p>In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if offered and tap Add. Open Relay Home from its icon. If asked to connect again, {qrOnly?'choose Scan laptop QR and approve a fresh code.':'request a browser code from the laptop.'}</p></details>
        <details className="placement"><summary>Install on Android</summary><p>Open the Chrome menu. Choose Add to Home screen, then Install. Closed-app alerts need the separate native Android receiver, pairing and notification permission.</p></details>
        <details className="placement"><summary>Connection help</summary><p>Keep the laptop awake and both devices on the same private network. If you use Tailscale, reconnect it on both devices. Keep this page open to retry automatically. Never continue past a certificate warning.</p></details>
        <p>Browser alerts update while open. Background notifications require the separately paired Android receiver.</p>
        <button disabled={!online} onClick={()=>open('logout')}>Disconnect this browser</button></section></div></>}
    {tab==='Lab'&&<LabTools tool={tool} pickTool={pickTool} connected={online&&!!data}/>}
    <nav aria-label="Main navigation">{tabs.map(t=><button key={t} disabled={!data&&t!=='Lab'&&t!=='Home'} aria-pressed={t===tab} onClick={()=>choose(t)}><Icon name={t}/>{t}</button>)}</nav>
    </main>}
    <dialog ref={dialog} onCancel={close} aria-labelledby="sheet-title">
      <div className="spread"><h2 id="sheet-title">{sheet==='sos'?'Emergency alert':sheet==='logout'?'Disconnect browser?':sheet==='visitor'?'Allow one visitor':sheet==='arm'?directed?'Arm entrance':'Arm watch':sheet==='disarm'?'Disarm watch':'Incident details'}</h2><button className="icon" aria-label="Close" onClick={close}><Icon name="Close"/></button></div>
      {error&&<p role="alert">{error}</p>}
      {sheet==='sos'?<>
        <p>This action is live, even in Lab. SOS requests a notification on a linked Android receiver. Without one, nobody is notified. Silent keeps the hub quiet. Loud also sounds the hub for 20 seconds. No emergency services are contacted.</p>
        {(['silent','loud','stop'] as const).map(mode=><button key={mode} disabled={busy||!online} className={mode==='loud'?'sos':''} onClick={()=>void act({action:'sos',mode},mode==='stop'?'Hub sound stopped':'SOS requested · Initial status')}>{mode==='silent'?'Silent SOS':mode==='loud'?'Loud SOS':'Stop hub sound'}</button>)}
      </>:sheet==='logout'?<button disabled={busy||!online} onClick={()=>void act({action:'logout'},'')}>Confirm disconnect</button>:
      selected?<Detail item={selected} data={data!} disabled={busy||!online} ack={()=>void act({action:'ack',id:sheet},'Acknowledged · Monitoring unchanged')}/>:
      (sheet==='arm'||sheet==='disarm'||sheet==='visitor')?<form onSubmit={e=>{
        e.preventDefault();
        if(sheet==='arm'&&(!f?.ready||!f.healthy||armed||f.phone&&!own))return;
        const pin=new FormData(e.currentTarget).get('pin');e.currentTarget.reset();
        if(sheet==='visitor')void act({action:'phoneVisitor',stream:camera.stream,id:disarmTarget.current,pin},'One doorway passage allowed for 30 seconds');
        else void act(sheet==='arm'?f?.phone?{action:'phoneArm',...camera.settings,pin,gate,sound}:{action:'arm',pin,gate,sound}:
          {action:'disarm',pin,id:disarmTarget.current},sheet==='arm'?'Watch armed':'Watch disarmed');
      }}><label>{sheet==='arm'?'Set a six-digit PIN':'Watch PIN'}<input type="password" autoComplete="off" inputMode="numeric" name="pin" required maxLength={6} pattern="[0-9]{6}"/></label>
        {sheet==='visitor'&&<p>Allows one doorway crossing in the next 30 seconds. Other alerts remain active.</p>}
        {sheet==='arm'&&<label><input type="checkbox" checked={sound} onChange={e=>ring(e.target.checked)}/> Play a sound on the hub</label>}
        {sheet==='arm'&&!f?.healthy&&<small role="status">Waiting for fresh analysis before arming…</small>}
        <button disabled={busy||!online||sheet==='arm'&&!f?.healthy} className="main-action">Confirm {sheet}</button></form>:<p>This incident has left recent activity.</p>}
    </dialog>
  </div>;
}
function Detail({item,data,disabled,ack}:{item:Item;data:HomeData;disabled:boolean;ack:()=>void}){
  const events=data.watch.events.filter(e=>e.observation&&item.relatedEventIds.includes(e.observation.eventId)).reverse();
  return <><span className="badge">{item.sourceKind==='replay'?'Replay':'Camera'} · {item.severity}</span>
    <h3>{title(item)}</h3><p>{item.kind&&describeEvent(item.kind).reason}</p>
    {item.kind==='intrusion'&&<small>Check the video before acting. Two people passing close together can appear as one track. The score measures person detection only.</small>}
    {item.relatedIncidentId&&<p className="amber">Visibility changed soon after an entry on this camera.</p>}
    {events.map(e=><div key={e.observation!.eventId} className="log"><small>{time(e.at)} · {watchLabels[e.kind]}</small>
      {e.observation?.direction&&<b>Track {e.observation.trackId} · Inward · {Math.round(e.observation.confidence!*100)}% person confidence</b>}</div>)}
    <p>{item.evidenceCount?'Encrypted evidence on the hub':'No linked snapshot'}</p><h2>Delivery</h2>
    {item.deliveryAttempts.length===0&&<p>No confirmed delivery recorded.</p>}
    {item.deliveryAttempts.map((a,n)=><small key={n}>{time(a.at)} · {a.channel==='home'?'Home browser':a.channel} · {a.result==='accepted'?'Service accepted':a.result==='received'?'Device received':a.result}</small>)}
    {item.acknowledgedAt?<p className="mint">Acknowledged · {time(item.acknowledgedAt)}</p>:<button className="main-action" disabled={disabled} onClick={ack}>Acknowledge</button>}
    <small>Acknowledging keeps the watch active.</small></>;
}

type Tool='electrical'|'home'|'recording'|'results';
const Results=React.lazy(()=>import('./Results'));
function LabTools({tool,pickTool,connected=false}:{tool:Tool;pickTool:(t:Tool)=>void;connected?:boolean}){
  return <><div className="switcher study" role="group" aria-label="Practice tools">
      <button aria-pressed={tool==='electrical'} onClick={()=>pickTool('electrical')}>Electrical lab</button>
      <button aria-pressed={tool==='home'} onClick={()=>pickTool('home')}>3D home</button>
      <button aria-pressed={tool==='recording'} onClick={()=>pickTool('recording')}>Recording</button>
      <button aria-pressed={tool==='results'} onClick={()=>pickTool('results')}>Results</button></div>
      <div hidden={tool!=='electrical'}><Lab/></div>
      {tool==='recording'&&<React.Suspense fallback={<p>Opening local review…</p>}><Recorded connected={connected}/></React.Suspense>}
      {tool==='home'&&<React.Suspense fallback={<p>Opening practice home…</p>}><Practice/></React.Suspense>}
      {tool==='results'&&<React.Suspense fallback={<p>Opening measurements…</p>}><Results/></React.Suspense>}</>;
}
function ExamLab(){
  const [tool,pickTool]=useState<Tool>(location.hash==='#recording'?'recording':'electrical');
  return <div className="shell exam"><header><Brand/><span className="badge">Offline lab</span></header>
    <main><LabTools tool={tool} pickTool={pickTool}/></main></div>;
}
const isolated=location.hostname==='127.0.0.1'&&!!document.querySelector('meta[name="relay-exam-lab"]');
createRoot(document.getElementById('root')!).render(isolated?<ExamLab/>:<App/>);
if(!isolated&&'serviceWorker' in navigator)void navigator.serviceWorker.register('/home/sw.js',{scope:'/home/'}).catch(()=>undefined);
