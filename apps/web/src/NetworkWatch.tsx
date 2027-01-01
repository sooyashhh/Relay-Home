import React,{useEffect,useRef,useState} from 'react';
import {cameraCoverage,defaultGate,isWholeFrame,modeNames,validGate,watchLabels,type Gate,type Foot,type WatchState,type Zone} from '@relay/core';
import {GateEditor,GateTools} from './GateEditor';
import {Safety} from './Safety';

type Frame={networks?:{name:string;address:string}[];units?:string[];channels?:string[];saved?:boolean;connected:boolean;ready:boolean;healthy:boolean;seq:number;frameAt:number;gate?:Gate;
  points:Foot[];tentative?:Foot[];limited?:boolean;issue?:string;bitmap?:string;fixture?:boolean;zone?:Zone;phone?:boolean};
export type CameraApi=(data:object)=>Promise<Frame>;
export function NetworkWatch({watch,online,api,send,back}:{
  watch:WatchState;online:boolean;api:CameraApi;send:(data:object)=>Promise<WatchState>;back:()=>void;
}){
  const [gate,setGate]=useState(defaultGate),[frame,show]=useState<Frame>();
  const [pending,wait]=useState(false),[message,warn]=useState(''),[sound,ring]=useState(true);
  const [offline,disconnect]=useState(false);
  const armed=!!watch.id,call=useRef(api);call.current=api;
  const [connected,connect]=useState(armed);
  const [options,devices]=useState<Frame>(),[network,selectNet]=useState(''),[units,list]=useState<string[]>(),[channels,profiles]=useState<string[]>();
  const [saved,remember]=useState(false);
  useEffect(()=>{
    if(!online||connected)return;
    let active=true;
    void call.current({action:'options'}).then(r=>{
      if(!active)return;devices(r);remember(!!r.saved);selectNet(r.networks?.[0]?.address??'');
    }).catch(()=>{if(active)warn('Open the Windows hub to search for cameras.');});
    return ()=>{active=false;};
  },[online,connected]);
  const address=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if(!connected)return;
    let active=true,after=0,bmp='',timer:number;
    async function poll(){
      try{
        const result=await call.current({action:'read',after});
        if(!active)return;
        if(!result.connected&&!armed){connect(false);show(undefined);return;}
        if(result.bitmap){bmp=result.bitmap;after=result.seq;}
        if(!result.ready){bmp='';after=0;}
        show({...result,bitmap:bmp});disconnect(false);
        if(result.gate)setGate(result.gate);
      }catch{if(active)disconnect(true);}
      finally{if(active)timer=window.setTimeout(poll,watch.input==='wifi'?160:320);}
    }
    void poll();
    return ()=>{active=false;clearTimeout(timer);};
  },[connected,armed,watch.input]);
  const viewing=connected&&!!frame?.ready&&online&&!offline;
  const ready=viewing&&frame?.healthy;
  const coverage=cameraCoverage(frame?.points.length??0,!!ready,frame?.limited);
  const problem=offline||!online?'Hub offline':frame?.issue||'';
  const status=problem?'Check connection':!connected?'Setup':!viewing?'Connecting…':!ready?'Checking video…':armed?'Armed':'Preview';
  async function run(fn:()=>Promise<void>){
    warn('');wait(true);
    try{await fn();}
    catch(e){warn(e instanceof Error?e.message:'Check the connection and try again.');}
    finally{wait(false);}
  }
  function cancel(){
    void run(async()=>{
      if(connected&&online)await api({action:'stop'});
      back();
    });
  }
  const phone=watch.input==='wifi';
  const uncertain=ready&&(!phone||watch.directional)&&!!frame?.tentative?.length;
  const recent=watch.events.filter(e=>e.observation?.sourceId===(phone?'laptop-wifi':'laptop-rtsp')).slice(0,5);
  return <main className="network-watch">
    <div className="nw-heading"><div><small>Windows hub {frame?.fixture?'· Test replay':''}</small><h1>{phone?'Phone camera':'Entrance camera'}</h1></div>
      <strong role="status" className={problem?'caution':''}>{status}</strong></div>
    <Safety/>
    {!connected?<div className="nw-setup">
      <h2>Connect a camera or recorder</h2>
      {saved&&<><button className="nw-primary" disabled={pending||!online} onClick={()=>void run(async()=>{await api({action:'recall'});connect(true);})}>Open saved camera</button>
        <button disabled={pending} onClick={()=>void run(async()=>{await api({action:'forget'});remember(false);})}>Forget saved camera</button></>}
      <p>Use the same home network as your CCTV. Search only on a network you manage.</p>
      {!!options?.networks?.length&&<label>Home network<select value={network} onChange={e=>{selectNet(e.target.value);list(undefined);profiles(undefined);}}>
        {options.networks.map((n,i)=><option key={n.address} value={n.address}>{n.name} {i+1}</option>)}</select></label>}
      <button className="nw-primary" disabled={!online||pending||!network} onClick={()=>void run(async()=>{
        profiles(undefined);list(undefined);list((await api({action:'find',network})).units??[]);
      })}>{pending?'Please wait…':'Find my cameras'}</button>
      {units?.length===0&&<p role="status">No cameras found. Enable ONVIF on the recorder, check that both devices use the same Wi-Fi and turn off guest isolation. Some cloud-only cameras cannot connect.</p>}
      {!!units?.length&&!channels&&<form onSubmit={e=>{
        e.preventDefault();const form=new FormData(e.currentTarget);e.currentTarget.reset();
        void run(async()=>profiles((await api({action:'login',unit:Number(form.get('unit')),user:form.get('user'),password:form.get('password')})).channels));
      }}>
        <label>Camera or recorder<select name="unit">{units.map((n,i)=><option key={i} value={i}>{n}</option>)}</select></label>
        <label>Camera username<input name="user" autoComplete="off" required maxLength={128}/></label>
        <label>Camera password<input type="password" name="password" autoComplete="off" required maxLength={256}/></label>
        <small>Use a view-only camera account on trusted Wi-Fi. Some recorders send video without encryption.</small>
        <button className="nw-primary" disabled={pending}>Show channels</button>
      </form>}
      {channels&&<form onSubmit={e=>{
        e.preventDefault();const index=Number(new FormData(e.currentTarget).get('profile'));
        void run(async()=>{await api({action:'select',index});profiles(undefined);list(undefined);connect(true);});
      }}>
        <label>Video channel<select name="profile">{channels.map((n,i)=><option key={i} value={i}>{n}</option>)}</select></label>
        <button className="nw-primary" disabled={pending}>Preview camera</button>
      </form>}
      <details><summary>Advanced · RTSP address</summary><form onSubmit={e=>{
      e.preventDefault();
      const channel=Number(new FormData(e.currentTarget).get('channel'));
      const url=address.current!.value.trim();address.current!.value='';
      void run(async()=>{await api({action:'connect',address:url,channel});connect(true);});
    }}>
      <p>Use a private RTSP address from your camera or recorder on trusted Wi-Fi. The Windows WiFi edition includes the video tools.</p>
      <label>RTSP address<input ref={address} required autoComplete="off" type="password" maxLength={1024} placeholder="rtsp://…"/></label>
      <label>Channel<input type="number" name="channel" min="1" max="256" defaultValue="1" required/></label>
      <p>Use <code>{'{channel}'}</code> in the address to switch recorder channels. A fixed address selects its own stream.</p>
      <button className="nw-primary" disabled={!online||pending}>Test connection</button>
      </form></details>
      <button type="button" onClick={cancel} disabled={pending}>Other cameras</button>
    </div>:<div className="nw-grid">
      <section className="nw-camera">
        {viewing&&frame?.bitmap?<div className={'nw-picture'+(armed?' locked':'')+(phone?' nw-phone':'')}>
          <img alt={phone?'Phone camera preview':'Entrance camera preview'} onLoad={e=>{
            const img=e.currentTarget;
            if(phone)img.parentElement?.style.setProperty('--phone-ratio',String(img.naturalWidth/img.naturalHeight));
          }} src={'data:image/bmp;base64,'+frame.bitmap}/>
          {(!phone||watch.directional)&&<GateEditor gate={gate} change={setGate} locked={armed||pending} points={frame.points} tentative={frame.tentative}/>}
        </div>:<div className="nw-blank" role="status"><b>{armed?'Monitoring interrupted':'Waiting for video'}</b>
          <p>{problem||'The hub is checking the stream and will reconnect automatically.'}</p></div>}
        <div className="nw-caption"><span>{!viewing?'No fresh video':uncertain&&!frame?.points.length?'No confirmed person':coverage.label}</span>
          {frame?.frameAt?<time>Last frame · {new Date(frame.frameAt).toLocaleTimeString()}</time>:null}</div>
        {uncertain&&<small>Amber ring · Uncertain track</small>}
        {coverage.warning&&<p role="status">{coverage.warning}</p>}
      </section>
      <form className="nw-actions" onSubmit={e=>{
        e.preventDefault();const pin=String(new FormData(e.currentTarget).get('pin'));e.currentTarget.reset();
        void run(async()=>{
          if(armed){await send({action:'disarm',id:watch.id,pin});back();}
          else await api({action:'arm',gate,pin,sound});
        });
      }}>
        <h2>{armed?phone&&isWholeFrame(frame?.zone)?'Whole frame motion':phone&&!watch.directional&&watch.mode==='motion'?'Motion in a zone':modeNames[watch.mode]+' watch':'Mark the entrance'}</h2>
        {!armed?<><button type="button" disabled={pending||!ready} onClick={()=>void run(async()=>{await api({action:'save'});remember(true);warn('Saved securely on this Windows account.');})}>{saved?'Replace saved camera':'Save this camera'}</button>
          <small>Saving remembers one connection on this laptop. You still choose when to arm.</small><p>Drag the white line across the entrance. Choose Zone to move the corners. Point the arrow toward the protected side.</p>
          <GateTools gate={gate} change={setGate} locked={pending}/>
          <label className="nw-toggle"><input type="checkbox" checked={sound} onChange={e=>ring(e.target.checked)}/> Play a sound on the hub</label></>:
          <p>{phone?'Keep Relay Home open and the camera phone awake. Resume sharing on that phone if interrupted.':'The hub keeps watching after you close this app. Keep the laptop awake and connected.'}</p>}
        {armed&&watch.feedLost&&<p role="alert">Camera disconnected. The hub is retrying.</p>}
        {armed&&watch.alarm&&watch.alarm!=='lost'&&<p role="alert">{watchLabels[watch.alarm]}</p>}
        {armed&&viewing&&!ready&&<p role="alert">Video is available. Person detection is degraded.</p>}
        <label>{armed?'Watch PIN':'Set a six-digit PIN'}<input autoComplete="off" name="pin" type="password" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6}/></label>
        <button className="nw-primary" disabled={pending||!online||!armed&&(!ready||!validGate(gate))}>{armed?'Disarm watch':'Arm entrance'}</button>
        {!armed&&<button type="button" disabled={pending} onClick={cancel}>Stop preview</button>}
      </form>
    </div>}
    {message&&<p className="nw-error" role="alert">{message}</p>}
    {recent.length>0&&<section className="nw-history"><h2>Recent activity</h2>
      {recent.map(e=><div key={e.observation!.eventId}><div><b>{watchLabels[e.kind]}</b>
        {e.kind==='intrusion'&&<p>Track {e.observation?.trackId} crossed inward and stayed inside · {Math.round(e.observation!.confidence!*100)}% person confidence</p>}
        </div><time>{e.observation!.sourceKind==='live'?'':'Replay · '}{new Date(e.at).toLocaleTimeString()}</time></div>)}
    </section>}
  </main>;
}
