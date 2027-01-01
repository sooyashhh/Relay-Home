import React,{useCallback,useEffect,useRef,useState} from 'react';
import {defaultZone,modeHelp,wholeFrame,type Zone} from '../../../packages/core/src/watch';
import {profiles,type Profile} from '../../../packages/core/src/protection';

type Api=(body:object)=>Promise<{stream:string}>;
export function usePhoneCamera(api:Api,paired:boolean){
  const [stream,set]=useState(''),[starting,busy]=useState(false),[error,warn]=useState('');
  const [front,flip]=useState(false),[mode,choose]=useState<'entry'|'door'|'window'|'item'|'motion'|'whole'>('entry');
  const [profile,select]=useState<Profile>('Away'),[zone,move]=useState(defaultZone);
  const [family,match]=useState(false),[fallWatch,fall]=useState(false),[pictures,save]=useState(false);
  const video=useRef<HTMLVideoElement>(null);
  const [processed,showHub]=useState(false);
  const attach=useCallback((node:HTMLVideoElement|null)=>{
    if(!node)return;
    node.srcObject=video.current?.srcObject??null;
    void node.play().catch(()=>{if(node.isConnected)showHub(true);});
  },[]);
  const current=useRef<{end:()=>void}|undefined>(undefined);
  useEffect(()=>{
    const stop=()=>current.current?.end();
    const hide=()=>{if(document.hidden&&current.current){stop();warn('Sharing paused. Keep the phone open and resume from Home.');}};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',stop);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',stop);stop();};
  },[]);
  useEffect(()=>{if(!paired)current.current?.end();},[paired]);
  async function start(){
    if(current.current||!paired||!video.current)return;
    const node=video.current;
    let stopped=false,media:MediaStream|undefined,key='',timer=0,serial=0,previous=-1,lastGood=Date.now();
    let lock:WakeLockSentinel|undefined;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
    function end(message=''){
      if(stopped)return;
      stopped=true;current.current=undefined;
      clearTimeout(timer);void lock?.release().catch(()=>undefined);
      node.srcObject=null;media?.getTracks().forEach(t=>t.stop());
      if(key)void api({action:'phoneStop',stream:key}).catch(()=>undefined);
      set('');busy(false);warn(message);
    }
    current.current={end};busy(true);warn('');showHub(false);
    try{
      media=await navigator.mediaDevices.getUserMedia({audio:false,video:{
        facingMode:{ideal:front?'user':'environment'},width:{ideal:960},height:{ideal:540},frameRate:{ideal:24,max:30}}});
      if(stopped){media.getTracks().forEach(t=>t.stop());return;}
      node.srcObject=media;
      const track=media.getVideoTracks()[0];
      track.onended=()=>end('Camera interrupted. Check access and resume sharing.');
      await node.play();
      if(stopped)return;
      const result=await api({action:'phoneStart'});
      key=result.stream;
      if(stopped){await api({action:'phoneStop',stream:key});return;}
      set(key);busy(false);lastGood=Date.now();
      void navigator.wakeLock?.request('screen').then(l=>{if(stopped)void l.release();else lock=l;}).catch(()=>undefined);
      async function push(){
        if(stopped)return;
        const then=Date.now();
        if(then-lastGood>12000){end('Video stopped. Check Wi-Fi and camera access, then resume.');return;}
        if(!track.muted&&node.readyState>=2&&node.currentTime!==previous){
          previous=node.currentTime;
          const scale=416/Math.max(node.videoWidth,node.videoHeight);
          const w=Math.round(node.videoWidth*scale),h=Math.round(node.videoHeight*scale);
          if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
          try{
            ctx.drawImage(node,0,0,w,h);
            const response=await fetch('/home/frame',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(3000),
              headers:{'Content-Type':'application/octet-stream','X-Relay-Home':'1','X-Relay-Stream':key,
                'X-Relay-Seq':String(++serial),'X-Relay-Width':String(w),'X-Relay-Height':String(h)},
              body:ctx.getImageData(0,0,w,h).data.buffer});
            if(stopped)return;
            if(!response.ok){
              const issue=await response.json().catch(()=>({}));
              end(issue.error==='Camera session ended.'?'':issue.error||'Camera session ended. Check access on the laptop.');return;
            }
            lastGood=Date.now();warn('');
          }catch{if(!stopped)warn('Reconnecting to your hub…');}
        }
        if(!stopped)timer=window.setTimeout(push,Math.max(40,160-(Date.now()-then)));
      }
      void push();
    }catch(e){
      if(stopped)return;
      end((e as {status?:number}).status?(e as Error).message:
        'Camera unavailable. Allow camera access, close other camera apps and try again.');
    }
  }
  const directional=mode==='entry';
  const whole=mode==='whole';
  const settings={stream,mode:directional||whole?'motion':mode,directional,profile,family,fallWatch,zone:whole?wholeFrame:zone,pictures:pictures?'priority':'off'};
  const buttons=<div className="switcher" role="group" aria-label="Phone lens">
    <button aria-pressed={!front} onClick={()=>flip(false)}>Rear camera</button>
    <button aria-pressed={front} onClick={()=>flip(true)}>Front camera</button></div>;
  const selector=<label className="phone-select">Watch for
      <select value={mode} onChange={e=>choose(e.target.value as typeof mode)}>
        <option value="whole">Whole frame motion</option>
        <option value="entry">Inward entry</option><option value="door">Door activity</option>
        <option value="window">Window activity</option><option value="item">Valuable moved</option>
        <option value="motion">Motion in a zone</option>
      </select>
    </label>;
  const options=<>
    {whole&&<small>Watches all four corners and the centre for sustained movement. Keep the phone still. No line crossing is required.</small>}
    {!directional&&!whole&&<><small>{modeHelp[mode]} Tap the video to move the box.</small>
      <label className="zone-size">Area size<input type="range" min="15" max="85" value={Math.round(zone.width*100)}
        onChange={e=>move(region(zone.x+zone.width/2,zone.y+zone.height/2,Number(e.target.value)/100))}/></label></>}
    <details className="placement phone-options"><summary>Detection &amp; privacy</summary>
      <div className="switcher">{profiles.map(p=><button key={p} aria-pressed={profile===p} onClick={()=>select(p)}>{p}</button>)}</div>
      <label><input type="checkbox" checked={family} onChange={e=>match(e.target.checked)}/>Family hints &amp; replay checks</label>
      <small>Uses enrolled profiles on your laptop. A possible match never disarms the watch.</small>
      <label><input type="checkbox" checked={fallWatch} onChange={e=>fall(e.target.checked)}/>Possible fall alerts</label>
      <label><input type="checkbox" checked={pictures} onChange={e=>save(e.target.checked)}/>Encrypted incident photos</label>
      <small>Only for suspected tampering, replay or repeated attempts. Up to 20 on the laptop.</small>
      <p>{directional?'Passing people stay quiet. A confirmed inward crossing triggers an alert.':'People, groups, lingering and repeat visits can also trigger alerts.'}</p>
    </details></>;
  return {stream,error,directional,settings,selector,options,zone,move,whole,
    local:!!stream&&!processed,
    view:<video muted playsInline autoPlay ref={attach} aria-label="Live local camera"
      onResize={e=>{const v=e.currentTarget;if(v.videoHeight)v.parentElement?.style.setProperty('--frame-ratio',String(v.videoWidth/v.videoHeight));}}/>,
    switchView:<button className="edit-zone" onClick={()=>showHub(!processed)}>{processed?'Show smooth live view':'Show hub analysis'}</button>,
    source:<video muted playsInline className="phone-sensor" aria-hidden="true" ref={video}/>,
    stop:<button className="stop-sharing" onClick={()=>current.current?.end()}>Stop sharing</button>,
    launch:(resume:boolean,online:boolean)=><>{!starting&&buttons}
      <small>Video only. Your Windows hub and approved browsers can see this view. Keep the phone awake and Relay Home open.</small>
      {starting?<button onClick={()=>current.current?.end()}>Cancel camera request</button>:
        <button className="main-action" disabled={!online} onClick={()=>void start()}>{resume?'Resume camera':'Use this phone as a camera'}</button>}</>};
}
function region(x:number,y:number,width:number){
  const clamp=(v:number)=>Math.max(0,Math.min(1-width,v-width/2));
  return {x:clamp(x),y:clamp(y),width,height:width};
}
export function Area({zone,move}:{zone:Zone;move?:(z:Zone)=>void}){
  return <button className="phone-area" disabled={!move} aria-label="Move watched area"
    onKeyDown={e=>{
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(dx||dy){e.preventDefault();move?.(region(zone.x+zone.width/2+dx*.03,zone.y+zone.height/2+dy*.03,zone.width));}
    }} onClick={e=>{
      if(!e.detail)return;
      const r=e.currentTarget.getBoundingClientRect();
      move?.(region((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,zone.width));
    }}><span style={{left:zone.x*100+'%',top:zone.y*100+'%',width:zone.width*100+'%',height:zone.height*100+'%'}}/></button>;
}
