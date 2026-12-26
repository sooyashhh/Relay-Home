import React,{useEffect,useRef,useState} from 'react';

export type Input={kind:'device';id:string}|{kind:'window'};
export function releaseFeed(feed?:MediaStream|null){
  feed?.getTracks().forEach(t=>t.stop());
}
export async function requestFeed(input:Input){
  if(input.kind==='device'){
    return navigator.mediaDevices.getUserMedia({audio:false,video:{
      width:{ideal:1280},height:{ideal:720},...(input.id?{deviceId:{exact:input.id}}:{})
    }});
  }
  const result=await navigator.mediaDevices.getDisplayMedia({
    audio:false,video:{displaySurface:'window',frameRate:{ideal:12,max:20}},
    monitorTypeSurfaces:'exclude',selfBrowserSurface:'exclude',surfaceSwitching:'exclude'
  } as DisplayMediaStreamOptions);
  const track=result.getVideoTracks()[0];
  if(!track||track.getSettings().displaySurface!=='window'||result.getAudioTracks().length){
    releaseFeed(result);
    throw Error('Choose a dedicated camera window.');
  }
  return result;
}

function Picker({open,busy,exclude}:{open:(input:Input)=>void;busy:boolean;exclude?:string}){
  const [list,set]=useState<MediaDeviceInfo[]>([]),[pending,wait]=useState(false),[message,tell]=useState('');
  const revision=useRef(0);
  useEffect(()=>{
    const media=navigator.mediaDevices;
    if(!media)return;
    const refresh=async()=>{
      const at=++revision.current;
      const devices=await media.enumerateDevices().catch(()=>[]);
      if(at===revision.current)set(devices.filter(d=>d.kind==='videoinput'&&d.deviceId&&d.deviceId!==exclude));
    };
    void refresh();media.addEventListener('devicechange',refresh);
    return ()=>{revision.current++;media.removeEventListener('devicechange',refresh);};
  },[exclude]);
  const reveal=async()=>{
    wait(true);tell('');
    const at=++revision.current;
    let permission:MediaStream|undefined;
    try{
      permission=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
      const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId&&d.deviceId!==exclude);
      if(at===revision.current){set(devices);if(!devices.length)tell('No other camera available. Check the recorder connection.');}
    }catch{tell('Could not list local cameras. Check permission and the adapter.');}
    finally{releaseFeed(permission);wait(false);}
  };
  return <div className="input-picker">
    <p>Choose a camera or a recorder connected through a video capture adapter.</p>
    {list.map((d,i)=><button key={d.deviceId} disabled={busy||pending} onClick={()=>open({kind:'device',id:d.deviceId})}>{d.label||'Input '+(i+1)}</button>)}
    {!list.length&&!exclude&&<>
      <button disabled={busy||pending} onClick={()=>void reveal()}>List connected cameras</button>
      <small>Allow camera access to identify inputs. This briefly opens the default camera.</small>
    </>}
    {!list.length&&exclude&&<small>Connect another video input to see it here.</small>}
    {message&&<p role="alert">{message}</p>}
    {typeof navigator.mediaDevices?.getDisplayMedia==='function'&&<>
      <b>Already using a CCTV app?</b>
      <p>Open one live channel in its own window. Choose that window only. Keep it visible and free of private messages or controls.</p>
      <button disabled={busy||pending} onClick={()=>open({kind:'window'})}>Choose CCTV window</button>
    </>}
  </div>;
}

export function InstalledInput({open,busy}:{open:(input:Input)=>void;busy:boolean}){
  const [expanded,show]=useState(false);
  return <div className="camera-input">
    <button aria-expanded={expanded} disabled={busy} onClick={()=>show(!expanded)}>Use an installed camera or recorder {expanded?'−':'+'}</button>
    {expanded&&<Picker open={open} busy={busy}/>}
  </div>;
}

export function Companion({exclude,disabled}:{exclude?:string;disabled:boolean}){
  const [expanded,show]=useState(false),[live,display]=useState(false),[busy,wait]=useState(false),[problem,tell]=useState('');
  const target=useRef<HTMLVideoElement>(null),source=useRef<MediaStream|null>(null),epoch=useRef(0);
  function close(){
    epoch.current++;releaseFeed(source.current);source.current=null;
    if(target.current)target.current.srcObject=null;
    display(false);wait(false);
  }
  useEffect(()=>()=>{epoch.current++;releaseFeed(source.current);},[]);
  async function start(input:Input){
    const key=++epoch.current;
    wait(true);tell('');
    try{
      const feed=await requestFeed(input);
      if(epoch.current!==key||!target.current){releaseFeed(feed);return;}
      source.current=feed;
      const track=feed.getVideoTracks()[0];
      const lost=()=>{if(epoch.current===key){close();tell('Second view stopped. Check its connection.');}};
      track.onended=lost;track.onmute=lost;
      target.current.srcObject=feed;
      await target.current.play();
      if(epoch.current===key)display(true);
    }catch{if(epoch.current===key){close();tell('Second view unavailable. Choose another input or a dedicated CCTV window.');}}
    finally{if(epoch.current===key)wait(false);}
  }
  return <div className="camera-input companion">
    <button aria-expanded={expanded} disabled={disabled} onClick={()=>{close();tell('');show(!expanded);}}>
      {expanded?'Close second view':'Add a second live view'}
    </button>
    {expanded&&<>
      <p>View only. Alerts and snapshots use the main camera. This view closes when you leave this screen.</p>
      <video hidden={!live} muted playsInline ref={target} aria-label="Second camera, view only"/>
      {!live&&<Picker exclude={exclude} busy={disabled||busy} open={start}/>}
      {problem&&<p role="alert">{problem}</p>}
    </>}
  </div>;
}
