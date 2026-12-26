import React,{useEffect,useRef,useState} from 'react';

type Status={enabled:boolean;unavailable:boolean;report:string;draft?:string};
type Send=(request:{action:'internet';command:string})=>Promise<Status>;

export function InternetAlerts(){
  const send=(window as Window&{relaySafety?:Send}).relaySafety;
  const [status,set]=useState<Status>(),[expanded,open]=useState(false),[busy,wait]=useState(false);
  const [problem,tell]=useState(''),[confirm,ask]=useState(false),[draft,show]=useState('');
  const serial=useRef(0);
  useEffect(()=>{
    if(!send)return;
    let live=true;
    const refresh=async()=>{
      if(document.hidden)return;
      const start=serial.current;
      try{const r=await send({action:'internet',command:'status'});if(live&&start===serial.current)set(r);}
      catch{if(live&&start===serial.current)set(undefined);}
    };
    const hide=()=>{if(document.hidden){show('');ask(false);}else void refresh();};
    void refresh();const timer=setInterval(()=>void refresh(),3500);
    document.addEventListener('visibilitychange',hide);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',hide);};
  },[send]);
  useEffect(()=>{
    if(!draft)return;
    const expiry=setTimeout(()=>{show('');tell('Setup expired. Create a new topic.');},600000);
    return ()=>clearTimeout(expiry);
  },[draft]);
  if(!send)return null;
  async function act(command:string){
    if(busy||!send)return;
    wait(true);tell('');ask(false);serial.current++;
    try{
      const {draft:created,...r}=await send({action:'internet',command});
      set(r);show(!document.hidden&&created?created:'');
    }catch{show('');tell('Settings unavailable. Reopen setup and try again.');}
    finally{serial.current++;wait(false);}
  }
  return <div className="rh-internet">
    <button className="toggle-internet" disabled={busy} aria-expanded={expanded} onClick={()=>{
      if(expanded&&draft)void act('cancel');
      open(!expanded);show('');tell('');ask(false);
    }}>Internet alerts · {!status?'Unavailable':status.enabled?'On':status.unavailable?'Check setup':'Off'} {expanded?'−':'+'}</button>
    {expanded&&<div className="safety-body">
      <b>Camera warnings through ntfy</b>
      <p>Send only “Please check the app.” from this laptop. No images, names, incident details or SOS. The service sees the topic, connection and time. Anyone with the topic can read or send messages.</p>
      {status?.report&&<p role="status">{status.report}</p>}
      {status&&(status.enabled||status.unavailable)?<div className="safety-row">
        <button disabled={busy} onClick={()=>confirm?void act('remove'):ask(true)}>{confirm?'Confirm removal':'Turn off and forget topic'}</button>
        {confirm&&<button onClick={()=>ask(false)}>Cancel</button>}
      </div>:status&&<>
        <p>On the receiving phone, open ntfy and subscribe on ntfy.sh. Keep the topic private and away from a projector.</p>
        {draft?<><code className="topic" dir="ltr">{draft}</code>
          <p>Enter this exact topic in ntfy. Setup expires in ten minutes. No message is sent during setup.</p>
          <div className="safety-row"><button disabled={busy} onClick={()=>void act('enable')}>I've subscribed · Enable</button>
            <button disabled={busy} onClick={()=>void act('cancel')}>Cancel</button></div>
        </>:<div className="safety-row"><button disabled={busy} onClick={()=>void act('create')}>Create random topic</button></div>}
      </>}
      {problem&&<p role="alert">{problem}</p>}
    </div>}
  </div>;
}
