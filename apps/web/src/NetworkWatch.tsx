import React,{useEffect,useRef,useState} from 'react';
import {defaultGate,validGate,watchLabels,type Gate,type Foot,type WatchState} from '@relay/core';
import {GateEditor,GateTools} from './GateEditor';
import {Safety} from './Safety';

type Frame={connected:boolean;ready:boolean;healthy:boolean;seq:number;frameAt:number;gate?:Gate;
  points:Foot[];issue?:string;bitmap?:string;fixture?:boolean};
export type CameraApi=(data:object)=>Promise<Frame>;
export function NetworkWatch({watch,online,api,send,back}:{
  watch:WatchState;online:boolean;api:CameraApi;send:(data:object)=>Promise<WatchState>;back:()=>void;
}){
  const [gate,setGate]=useState(defaultGate),[frame,show]=useState<Frame>();
  const [pending,wait]=useState(false),[message,warn]=useState(''),[sound,ring]=useState(true);
  const [offline,disconnect]=useState(false);
  const armed=!!watch.id,call=useRef(api);call.current=api;
  const [connected,connect]=useState(armed);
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
      finally{if(active)timer=window.setTimeout(poll,320);}
    }
    void poll();
    return ()=>{active=false;clearTimeout(timer);};
  },[connected,armed]);
  const viewing=connected&&!!frame?.ready&&online&&!offline;
  const ready=viewing&&frame?.healthy;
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
  const recent=watch.events.filter(e=>e.observation?.sourceId==='laptop-rtsp').slice(0,5);
  return <main className="network-watch">
    <div className="nw-heading"><div><small>Windows hub {frame?.fixture?'· Test replay':''}</small><h1>Entrance camera</h1></div>
      <strong role="status" className={problem?'caution':''}>{status}</strong></div>
    <Safety/>
    {!connected?<form className="nw-setup" onSubmit={e=>{
      e.preventDefault();
      const channel=Number(new FormData(e.currentTarget).get('channel'));
      const url=address.current!.value.trim();address.current!.value='';
      void run(async()=>{await api({action:'connect',address:url,channel});connect(true);});
    }}>
      <h2>Connect a camera or recorder</h2>
      <p>Use a private RTSP address from your camera or recorder on trusted Wi-Fi. The hub needs FFmpeg.</p>
      <label>RTSP address<input ref={address} required autoComplete="off" type="password" maxLength={1024} placeholder="rtsp://…"/></label>
      <label>Channel<input type="number" name="channel" min="1" max="256" defaultValue="1" required/></label>
      <p>Use <code>{'{channel}'}</code> in the address to switch recorder channels. A fixed address selects its own stream.</p>
      <button className="nw-primary" disabled={!online||pending}>Test connection</button>
      <button type="button" onClick={cancel} disabled={pending}>Other cameras</button>
      <small>The hub forgets the address when you stop. Use a view-only account.</small>
    </form>:<div className="nw-grid">
      <section className="nw-camera">
        {viewing&&frame?.bitmap?<div className={'nw-picture'+(armed?' locked':'')}>
          <img alt="Entrance camera preview" src={'data:image/bmp;base64,'+frame.bitmap}/>
          <GateEditor gate={gate} change={setGate} locked={armed||pending} points={frame.points}/>
        </div>:<div className="nw-blank" role="status"><b>{armed?'Monitoring interrupted':'Waiting for video'}</b>
          <p>{problem||'The hub is checking the stream and will reconnect automatically.'}</p></div>}
        <div className="nw-caption"><span>{ready?frame?.points.length?frame.points.length+' detected':'No person detected':viewing?'Analysis unavailable':'No fresh video'}</span>
          {frame?.frameAt?<time>Last frame · {new Date(frame.frameAt).toLocaleTimeString()}</time>:null}</div>
      </section>
      <form className="nw-actions" onSubmit={e=>{
        e.preventDefault();const pin=String(new FormData(e.currentTarget).get('pin'));e.currentTarget.reset();
        void run(async()=>{
          if(armed){await send({action:'disarm',id:watch.id,pin});back();}
          else await api({action:'arm',gate,pin,sound});
        });
      }}>
        <h2>{armed?'Entrance watch':'Mark the entrance'}</h2>
        {!armed?<><p>Drag the white line across the entrance. Choose Zone to move the corners. Point the arrow toward the protected side.</p>
          <GateTools gate={gate} change={setGate} locked={pending}/>
          <label className="nw-toggle"><input type="checkbox" checked={sound} onChange={e=>ring(e.target.checked)}/> Play a sound on the hub</label></>:
          <p>The hub keeps watching after you close this app. Keep the laptop awake and connected.</p>}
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
