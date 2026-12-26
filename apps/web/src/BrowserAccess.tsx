import React,{useEffect,useState} from 'react';
type Info={code?:string;url:string|null;count:number;validUntil?:number};
export function BrowserAccess({token}:{token:string}){
  const [info,show]=useState<Info>(),[error,warn]=useState(''),[busy,wait]=useState(false);
  const [confirm,ask]=useState(false);
  async function request(action:string){
    wait(true);warn('');ask(false);
    try{
      const r=await fetch('/api/home-devices',{method:'POST',headers:{Authorization:'Bearer '+token,
        'Content-Type':'application/json'},body:JSON.stringify({action})});
      if(!r.ok)throw Error();
      show(action==='cancel'?undefined:await r.json());
    }catch{warn('Open this setting on the Windows hub.');}
    finally{wait(false);}
  }
  useEffect(()=>{
    if(!info?.validUntil)return;
    const timer=setTimeout(()=>show({...info,code:undefined,validUntil:undefined}),Math.max(0,info.validUntil-Date.now()));
    return ()=>clearTimeout(timer);
  },[info]);
  return <div className="home-access">
    <button disabled={busy} onClick={()=>void request(info?'cancel':'status')}>{info?'Close browser access':'Home app & browser access'}</button>
    {info&&<div><h2>Home app</h2>
      <p>Open the <a href="/home/" target="_blank" rel="noopener noreferrer">home app on this laptop</a> or connect a phone using trusted HTTPS.</p>
      <p>{info.url?'Phone address · '+info.url:'Phone access is off. Configure a trusted HTTPS address on the hub first.'}</p>
      <p>{info.count} connected browser{info.count===1?'':'s'} · Access lasts 30 days.</p>
      {info.code?<p>Enter this once within five minutes. <b>{info.code}</b></p>:<button disabled={busy} onClick={()=>void request('issue')}>Show browser code</button>}
      {info.count>0&&<button disabled={busy} onClick={()=>confirm?void request('revoke'):ask(true)}>{confirm?'Confirm revoke all browsers':'Revoke browser access'}</button>}
    </div>}
    {error&&<span role="alert">{error}</span>}
  </div>;
}
