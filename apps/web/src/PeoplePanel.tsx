import React,{useEffect,useRef,useState} from 'react';
import {cameraSample,type VisionMode,type VisionReply,type VisionRequest} from '../../../packages/core/src/camera-sample';
import {feet,trackingFeet,cameraGateTracker,watchLabels,type Crossing,type Gate} from '@relay/core';
import type {Profile,PatternAlert} from '../../../packages/core/src/protection';
import {tileSource,type Tile} from '../../../packages/core/src/recorder';

export const analyse=(window as Window & {relayVision?:(request:VisionRequest)=>Promise<VisionReply>}).relayVision;

export function TrayPrompt({id}:{id:string}){
  const [detail,setDetail]=useState('');
  useEffect(()=>{
    let active=true,pending=false;
    async function read(){
      if(!analyse||pending||document.visibilityState!=='visible')return;
      pending=true;
      try{
        const reply=await analyse({action:'status',session:id});
        if(active)setDetail(reply.detail??'');
      }catch{if(active)setDetail('');}
      finally{pending=false;}
    }
    const clear=()=>{setDetail('');void read();};
    document.addEventListener('visibilitychange',clear);
    void read();
    const timer=setInterval(()=>void read(),650);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',clear);};
  },[id]);
  return detail?<div className="people-panel"><strong role="status">{detail}</strong>
    <p>Disarm with your PIN before changing protection settings.</p></div>:null;
}

export function PeoplePanel({video,mode,setMode,id,publish,busy,profile,fallWatch,tile,gate}:{
  gate?:Gate;
  tile:Tile;
  video:React.RefObject<HTMLVideoElement|null>;mode:VisionMode;setMode:(mode:VisionMode)=>void;
  id:string|null;publish:(signal:NonNullable<VisionReply['signal']>|PatternAlert|'intrusion',crossing?:Crossing)=>void;busy:boolean;profile:Profile;fallWatch:boolean;
}){
  const [reading,read]=useState<VisionReply>({});
  const [names,list]=useState<string[]>([]),[name,edit]=useState(''),[error,warn]=useState('');
  const [removing,confirm]=useState<string>(),[saving,save]=useState(false);
  const [adding,setAdding]=useState(false);
  const enroll=adding&&!id&&mode==='family';
  const preview=React.useMemo(()=>(enroll?'preview-enroll-':'preview-auto-')+crypto.randomUUID(),[mode,id,enroll]);
  const session=id??preview;
  const pending=useRef(false),changing=useRef(false);
  const emit=useRef(publish);emit.current=publish;
  useEffect(()=>{setAdding(false);},[id,mode]);
  useEffect(()=>{
    read({});warn('');edit('');confirm(undefined);list([]);
    if(mode==='off'||!analyse)return;
    let stale=false,last=-1,expiry:number|undefined;
    const expire=()=>{if(!stale)read({detail:'Waiting for a fresh camera check…'});};
    document.addEventListener('visibilitychange',expire);
    const sent=new Set<string>();
    const track=gate&&id?cameraGateTracker(gate):undefined;
    if(!id&&mode==='family'){
      changing.current=true;
      void analyse({action:'list',session}).then(r=>{
        if(!stale){list(r.names??[]);warn(r.error??'');}
      }).catch(()=>{if(!stale)warn('Profiles unavailable');}).finally(()=>{changing.current=false;});
    }
    async function tick(){
      const v=video.current;
      if(!v||!analyse||changing.current||pending.current||!v.srcObject||v.readyState<2||v.currentTime===last)return;
      last=v.currentTime;
      pending.current=true;
      let result:VisionReply;
      try{
        const at=performance.now(),source=tileSource(tile,v);
        const w=source instanceof HTMLVideoElement?source.videoWidth:source.width;
        const h=source instanceof HTMLVideoElement?source.videoHeight:source.height;
        const raw=cameraSample(source);
        if(!raw)return;
        result=await analyse({action:'sample',session,mode,raw,profile,fallWatch});
        if(track&&!stale&&result.bodies&&performance.now()-at<1200){
          for(const crossing of track(trackingFeet(feet(result.bodies,w,h,true),result.support,w,h),at))emit.current('intrusion',crossing);
        }
      }catch{result={detail:watchLabels.visionLost,signal:'visionLost'};}
      finally{pending.current=false;}
      if(stale||!result.detail)return;
      clearTimeout(expiry);
      expiry=window.setTimeout(expire,3000);
      read(result);
      if(id&&result.degraded&&!sent.has('visionLost')){sent.add('visionLost');emit.current('visionLost');}
      for(const signal of [result.signal,...(result.extra??[])]){
        if(id&&signal&&!sent.has(signal)){sent.add(signal);emit.current(signal);}
      }
    }
    const timer=setInterval(()=>void tick(),track?200:1000);
    return ()=>{stale=true;clearInterval(timer);clearTimeout(expiry);document.removeEventListener('visibilitychange',expire);};
  },[session,mode,id,video,profile,fallWatch,tile,gate]);
  async function update(action:'add'|'remove'|'clear',alias=''){
    if(!analyse||id||busy||changing.current)return;
    changing.current=true;save(true);warn('');
    try{
      // Do not interleave enrollment with a frame still being evaluated.
      while(pending.current)await new Promise<void>(done=>setTimeout(done,60));
      const reply=await analyse({action,name:alias,session});
      if(reply.error)warn(reply.error);
      else{list(reply.names??[]);edit('');confirm(undefined);read({});setAdding(false);}
    }catch{warn('Unable to change profiles. Check the private window.');}
    finally{save(false);changing.current=false;}
  }
  const locked=busy||saving;
  if(id&&mode==='off')return null;
  return <div className="people-panel">
    {!id&&<label><input type="checkbox" checked={mode!=='off'} disabled={locked}
      onChange={e=>setMode(e.target.checked?'people':'off')}/>Detect people in the full view</label>}
    {mode!=='off'&&<>
      <strong role="status">{reading.detail??'Starting person detection…'}</strong>
      {!id&&<><p>{gate?'Only confirmed entries trigger the gate alarm. Other safety checks stay active.':'Anyone in view can trigger an alert, even outside the box.'}</p>
        <label><input type="checkbox" checked={mode==='family'} disabled={locked}
          onChange={e=>setMode(e.target.checked?'family':'people')}/>Match family faces on this laptop</label>
        <p>Enable only with permission. Profiles stay encrypted here. A match never disarms the watch.</p>
        {mode==='family'&&<>
          {!enroll?<><p>Recognition is automatic, even in the tray. Only adding a profile needs head movements.</p>
            <div className="people-actions"><button disabled={locked||names.length>=12} onClick={()=>setAdding(true)}>Add family member</button></div></>:<>
          <p>{reading.ready?'Check complete. Save now with permission.':'Enter a nickname. Face the camera alone and follow the three prompts.'}</p>
          <div className="people-actions">
            <input aria-label="Family nickname" placeholder="Family nickname" maxLength={24} autoComplete="off"
              value={name} disabled={locked} onChange={e=>edit(e.target.value)}/>
            <button disabled={locked||!reading.ready||!name.trim()||names.length>=12} onClick={()=>void update('add',name.trim())}>Save with permission</button>
            <button disabled={locked} onClick={()=>setAdding(false)}>Cancel</button>
          </div></>}
          {names.map(n=><div key={n} className="people-actions">
            <span>{n}</span>
            {removing===n?<><button disabled={locked} onClick={()=>void update('remove',n)}>Confirm removal</button>
              <button onClick={()=>confirm(undefined)}>Cancel</button></>:<button disabled={locked} onClick={()=>confirm(n)}>Remove</button>}
          </div>)}
          {error&&<p role="alert">{error}</p>}
          {error&&!names.length&&<div className="people-actions">{removing==='*'?<>
            <button disabled={locked} onClick={()=>void update('clear')}>Permanently delete all</button>
            <button onClick={()=>confirm(undefined)}>Cancel</button></>:<button onClick={()=>confirm('*')}>Clear saved profiles</button>}</div>}
        </>}
      </>}
    </>}
  </div>;
}
