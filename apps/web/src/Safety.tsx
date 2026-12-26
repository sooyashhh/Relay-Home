import React,{useEffect,useRef,useState} from 'react';
import {watchLabels,type WatchSignal} from '@relay/core';
import {profiles,protectionHelp,captureChoices,captureNames,type Profile,type CaptureChoice} from '../../../packages/core/src/protection';
import './safety.css';
import {InternetAlerts} from './InternetAlerts';

type Photo={image:string;kind:WatchSignal|'familySeen';profile:Profile;at:number};
type Reply={ringing?:boolean;delivery?:string;received?:number;items?:string[];photo?:Photo;photoStatus?:string;message?:string};
export const safety=(window as Window & {relaySafety?:(request:object)=>Promise<Reply>}).relaySafety;

export function ProtectionSettings({profile,choose,pictures,capture,busy,people,directional}:{
  directional?:boolean;
  profile:Profile;choose:(profile:Profile)=>void;pictures:CaptureChoice;capture:(choice:CaptureChoice)=>void;busy:boolean;people:boolean;
}){
  return <div className="rh-protection">
    {directional?<p>Entry alerts require an inward crossing in every mode. Passing by or lingering outside stays quiet.</p>:<><strong>Protection mode</strong>
    <div className="profile-options">{profiles.map(p=><button key={p} disabled={busy} aria-pressed={p===profile} onClick={()=>choose(p)}>{p}</button>)}</div>
    <p>{people?protectionHelp(profile):'Turn on Detect people for visit and lingering alerts. Door and window activity checks still run.'}</p></>}
    {safety&&<><label>Encrypted snapshots
      <select value={pictures} disabled={busy} onChange={e=>capture(e.target.value as CaptureChoice)}>
        {captureChoices.map(c=><option key={c} value={c}>{captureNames[c]}</option>)}
      </select>
    </label><p>Only for a blocked or moved camera, suspected replay or repeated entry attempts. Keep up to 20 stills on this laptop with permission.</p></>}
  </div>;
}

export function Safety(){
  const [status,setStatus]=useState<Reply>({}),[opened,open]=useState<'sos'|'album'|null>(null);
  const [items,list]=useState<string[]>([]),[photo,show]=useState<Photo>(),[selected,select]=useState('');
  const [message,tell]=useState(''),[pending,wait]=useState(false),[remove,confirm]=useState(false);
  const [now,clock]=useState(Date.now);
  const serial=useRef(0);
  useEffect(()=>{
    if(!safety)return;
    let live=true;
    const check=async()=>{
      const at=serial.current;
      try{
        const result=await safety!({action:'status'});
        if(live&&at===serial.current){setStatus(result);clock(Date.now());}
      }catch{if(live)setStatus({});}
    };
    const hide=()=>{if(document.hidden){show(undefined);confirm(false);select('');}};
    document.addEventListener('visibilitychange',hide);
    void check();const interval=setInterval(()=>void check(),1400);
    return ()=>{live=false;clearInterval(interval);document.removeEventListener('visibilitychange',hide);};
  },[]);
  if(!safety)return null;
  async function act(action:string,id=''){
    if(!safety||pending)return;
    wait(true);tell('');confirm(false);serial.current++;
    try{
      const r=await safety({action,id});
      if(action==='view'){if(!document.hidden){show(r.photo);select(id);}}
      else if(action==='list'||action==='remove'){list(r.items??[]);show(undefined);select('');}
      else{
        setStatus(r);
        tell(action==='stop'?'Stopped the local SOS tone. Any sent request remains active.':
          action==='silent'?'Silent on this laptop.':'Local alarm requested for 20 seconds.');
      }
    }catch{tell('Could not complete that action. Check the local app and connection.');}
    finally{wait(false);serial.current++;}
  }
  function change(target:'sos'|'album'|null){
    tell('');show(undefined);select('');confirm(false);open(target);
    if(target==='album')void act('list');
  }
  return <section className="rh-safety" aria-label="Safety tools">
    <div className="safety-row">
      <button className="sos-action" aria-expanded={opened==='sos'} onClick={()=>change(opened==='sos'?null:'sos')}>Emergency SOS</button>
      <button disabled={pending} aria-expanded={opened==='album'} onClick={()=>change(opened==='album'?null:'album')}>Snapshots</button>
      {status.ringing&&<button onClick={()=>void act('stop')}>Stop SOS tone</button>}
    </div>
    {!opened&&<InternetAlerts/>}
    {!!status.received&&now-status.received<120000&&<strong role="alert">SOS from your paired phone · {new Date(status.received).toLocaleTimeString()}</strong>}
    {opened==='sos'&&<div className="safety-body">
      <b>Ask your paired phone for help</b>
      <p>Alarm sounds here for 20 seconds. Silent SOS stays quiet here. Both request an Android notification. No emergency services are called.</p>
      <div className="safety-row">
        <button className="sos-action" disabled={pending} onClick={()=>void act('loud')}>Sound alarm &amp; send</button>
        <button disabled={pending} onClick={()=>void act('silent')}>Send silent SOS</button>
      </div>
      {status.delivery&&<strong role="status">{status.delivery}</strong>}
    </div>}
    {message&&<p role="status">{message}</p>}
    {opened==='album'&&<div className="safety-body">
      <b>On this laptop · {items.length} of 20</b>
      <p>{status.photoStatus||'Enable encrypted snapshots before arming. No photos are sent to the phone.'}</p>
      <div className="safety-row">
        <select aria-label="Choose snapshot" value={selected} disabled={pending||!items.length} onChange={e=>void act('view',e.target.value)}>
          <option value="" disabled>{items.length?'Choose a snapshot':'No saved snapshots'}</option>
          {items.map((id,i)=><option key={id} value={id}>{i+1} · {new Date(Number(id.split('-')[0])).toLocaleString()}</option>)}
        </select>
        <button disabled={pending} onClick={()=>void act('list')}>Refresh</button>
      </div>
      {photo&&<>
        <img src={photo.image} alt="Local incident snapshot"/>
        <b>{watchLabels[photo.kind]} · {photo.profile} · {new Date(photo.at).toLocaleString()}</b>
        <div className="safety-row">
          <button disabled={pending} onClick={()=>remove?void act('remove',selected):confirm(true)}>{remove?'Confirm permanent deletion':'Delete snapshot'}</button>
          {remove&&<button onClick={()=>confirm(false)}>Cancel</button>}
        </div>
      </>}
    </div>}
  </section>;
}
