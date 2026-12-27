import React,{useEffect,useRef,useState} from 'react';
import qrcode from 'qrcode-generator';

type Info={code?:string;url:string|null;count:number;validUntil?:number;link?:string;until?:number;canEnable:boolean;
  claim?:{id:string;digits:string;label:string;approved:boolean};
  devices:{id:string;label:string;created:string}[]};
function PairCode({link}:{link:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const qr=qrcode(0,'M');qr.addData(link);qr.make();
    const count=qr.getModuleCount(),node=ref.current!;
    node.width=node.height=(count+8)*8;
    const ctx=node.getContext('2d')!;
    ctx.fillStyle='white';ctx.fillRect(0,0,node.width,node.height);
    ctx.fillStyle='black';
    for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*8,(y+4)*8,8,8);
  },[link]);
  return <canvas ref={ref} aria-label="Scan to request access" style={{width:'min(235px,100%)',height:'auto'}}/>;
}
export function BrowserAccess({token}:{token:string}){
  const [info,show]=useState<Info>(),[error,warn]=useState(''),[busy,wait]=useState(false);
  const [confirm,ask]=useState(''),version=useRef(0);
  async function request(action:string,id?:string,background=false){
    const run=++version.current;
    if(!background){wait(true);ask('');}warn('');
    try{
      const r=await fetch('/api/home-devices',{method:'POST',headers:{Authorization:'Bearer '+token,
        'Content-Type':'application/json'},body:JSON.stringify({action,id})});
      const result=await r.json();
      if(run!==version.current)return;
      if(!r.ok)throw Error(result.error||'Open this setting on the Windows hub.');
      show(prev=>action==='cancel'?undefined:{...result,link:result.link??(result.until===prev?.until?prev?.link:undefined)});
    }catch(e){if(run===version.current)warn(e instanceof Error?e.message:'Check the hub.');}
    finally{if(!background)wait(false);}
  }
  useEffect(()=>{
    if(!info||busy)return;
    if(info.validUntil){
      const timer=setTimeout(()=>void request('status'),Math.max(0,info.validUntil-Date.now()));
      return ()=>clearTimeout(timer);
    }
    if(!info.until)return;
    const timer=setTimeout(()=>void request('status',undefined,true),900);
    return ()=>clearTimeout(timer);
  },[info,busy,error]);
  const claim=info?.claim;
  return <div className="home-access">
    <button disabled={busy} onClick={()=>void request(info?'cancel':'status')}>{info?'Close browser access':'Home app & browser access'}</button>
    {info&&<div><h2>Connect your phone</h2>
      {claim?<><p>{claim.label} wants to connect. Only approve if both screens show this number.</p><b>{claim.digits}</b>
        <button disabled={busy||claim.approved} onClick={()=>void request('approve',claim.id)}>{claim.approved?'Waiting for phone…':'Approve device'}</button>
        <button onClick={()=>void request('deny')}>Decline</button></>:info.link?<><p>Open your phone camera and scan. Approve the matching number here within 90 seconds.</p>
          <PairCode link={info.link}/><p>Keep this code private.</p><button onClick={()=>void request('deny')}>Cancel invitation</button></>:
        info.url?<button disabled={busy} onClick={()=>void request('invite')}>Show QR code</button>:
        <><p>Phone access is off. Connect both devices to the same private Tailscale network with HTTPS enabled, or use the hub’s trusted Wi-Fi address.</p>
        {info.canEnable&&<><small>Setup requests a certificate. Its device name appears in public certificate logs.</small>
          <button disabled={busy} onClick={()=>void request('enable')}>Enable private phone access</button></>}</>}
      {!info.until&&<><p><a href="/home/" target="_blank" rel="noopener noreferrer">Open home app on this laptop</a></p>
        {info.code?<p>Enter this once within five minutes. <b>{info.code}</b></p>:<button disabled={busy} onClick={()=>void request('issue')}>Show browser code</button>}</>}
      <h3 style={{color:'#f7f6fb'}}>Authorized devices ({info.count})</h3>
      {info.devices.map(d=><div key={d.id}>{d.label} · {new Date(d.created).toLocaleString()}
        <button disabled={busy} onClick={()=>confirm===d.id?void request('forget',d.id):ask(d.id)}>{confirm===d.id?'Confirm removal':'Remove device'}</button></div>)}
      <button disabled={busy} onClick={()=>void request('status')}>Refresh devices</button>
      {info.count>0&&<button disabled={busy} onClick={()=>confirm==='all'?void request('revoke'):ask('all')}>{confirm==='all'?'Confirm revoke all browsers':'Revoke browser access'}</button>}
      <p>Access lasts 30 days. Remove lost phones here.</p>
    </div>}
    {error&&<span role="alert">{error}</span>}
  </div>;
}
