import React,{useEffect,useRef,useState} from 'react';
import qrcode from 'qrcode-generator';

type Info={code?:string;url:string|null;count:number;validUntil?:number;link?:string;until?:number;canEnable:boolean;
  lan?:{choices:{name:string;id:string}[];unavailable:boolean;active?:{name:string;issuer:string;file:string;fingerprint:string;expires:string}};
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
function Expiry({until}:{until:number}){
  const remaining=()=>Math.max(0,Math.ceil((until-Date.now())/1000));
  const [seconds,set]=useState(remaining);
  useEffect(()=>{
    const timer=setInterval(()=>set(remaining()),500);
    return ()=>clearInterval(timer);
  },[until]);
  return <small role="timer">{seconds?'Expires in '+seconds+' s':'Invitation expired. Show a new QR code.'}</small>;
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
    if(info.validUntil&&!info.until){
      const timer=setTimeout(()=>void request('status'),Math.max(0,info.validUntil-Date.now()));
      return ()=>clearTimeout(timer);
    }
    if(!info.until)return;
    const timer=setTimeout(()=>void request('status',undefined,true),900);
    return ()=>clearTimeout(timer);
  },[info,busy,error]);
  const claim=info?.claim,lan=info?.lan,active=lan?.active;
  const [adapter,select]=useState('');
  const selected=lan?.choices.find(c=>c.id===adapter)??lan?.choices[0];
  return <div className="home-access">
    <button disabled={busy} onClick={()=>void request(info?'cancel':'status')}>{info?'Close browser access':'Home app & browser access'}</button>
    {info&&<div className="device-link">
      <div className="link-stage">{claim?'3 of 3 · Confirm':info.link?'2 of 3 · Scan':'1 of 3 · Connect'}</div>
      <h2>{claim?'Check the number':info.link?'Scan with your camera':'Connect your phone'}</h2>
      {info.until&&<Expiry key={info.until} until={info.until}/>}
      {claim?<><p>{claim.label} wants to connect. Only approve if both screens show this number.</p><b>{claim.digits}</b>
        <button className="wifi-action" disabled={busy||claim.approved} onClick={()=>void request('approve',claim.id)}>{claim.approved?'Waiting for phone…':'Approve device'}</button>
        <button onClick={()=>void request('deny')}>Decline</button></>:info.link?<><p>Keep your phone on the same Wi-Fi. Open the link, then compare the numbers.</p>
          <PairCode link={info.link}/><p>Keep this code private. Stop if the browser shows a security warning.</p><button onClick={()=>void request('deny')}>Cancel invitation</button></>:
        info.url?<><p>Use a phone on your trusted home network.</p>
          <button className="wifi-action" disabled={busy} onClick={()=>void request('invite')}>Show QR code</button>
          {active&&<section className="wifi-guide">
          <div className="wifi-state">Wi-Fi access on · {active.name}</div>
          <details className="first-trust"><summary>First time on this phone?</summary>
          <p>Copy the certificate directly from this laptop to your phone using a trusted transfer. It lets your browser verify this hub.</p>
          <button disabled={busy} onClick={()=>void request('certificate')}>Show certificate file</button>
          <details><summary>Android setup</summary><p>In Settings, search for Install certificate. Select CA certificate and choose the copied file. Check the name below. Use Chrome to open the QR link.</p></details>
          <details><summary>iPhone setup</summary><p>Open the file, then install the profile in Settings → General → VPN &amp; Device Management. Under General → About → Certificate Trust Settings, enable full trust for the matching name. Scan in Camera and open in Safari.</p></details>
          <details><summary>Check the certificate</summary><p>Only trust your own file. Check the name and SHA-256 fingerprint where available. Stop at any browser warning.</p>
            <strong>{active.issuer}</strong><code>{active.fingerprint}</code><small>{active.file}</small>
            <p>Renew by turning Wi-Fi access off and setting it up again before {new Date(active.expires).toLocaleDateString()}. Remove the old certificate on your phone.</p></details>
          <p>Once trusted, scan the code and approve the matching number here.</p></details>
          <small>New phone? Set up trust above before scanning. Never continue past a certificate warning.</small>
        </section>}</>:
        <>{lan&&!lan.unavailable?<section className="wifi-guide"><div className="wifi-state">Same home network</div>
          <h3>Use your home Wi-Fi</h3>
          <p>Connect both devices to your trusted home network. Set up trust once on the phone, then scan to pair. No VPN needed.</p>
          {selected?<>{lan.choices.length>1&&<label>Home network <select value={selected.id} onChange={e=>select(e.target.value)}>{lan.choices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
          <button className="wifi-action" disabled={busy} onClick={()=>void request('wifi',selected.id)}>Enable home Wi-Fi</button>
          <small>Allows nearby devices on {selected.name} to request access. Restarts with this hub.</small></>:<p>Join your home Wi-Fi on the laptop, then refresh devices.</p>}</section>:
          <p>{lan?.unavailable?'Reconnect to your home network and refresh devices in 30 seconds. If your address changed, reset Wi-Fi access and set up trust again.':'Phone access is off. Set up a trusted HTTPS connection on the hub.'}</p>}
        {info.canEnable&&!lan?.unavailable&&<details className="wifi-guide"><summary>Already using Tailscale?</summary><p>Connect both devices and enable HTTPS. The device name appears in public certificate logs.</p>
          <button disabled={busy} onClick={()=>void request('enable')}>Enable private phone access</button></details>}</>}
      {!info.until&&info.url&&lan&&!active&&info.canEnable&&<details className="wifi-guide"><summary>Switch to home Wi-Fi</summary>
        <p>Disconnect the Tailscale link and its browsers, then enable home Wi-Fi here.</p>
        <button disabled={busy} onClick={()=>confirm==='overlay'?void request('overlayOff'):ask('overlay')}>{confirm==='overlay'?'Confirm disconnect':'Disconnect private link'}</button></details>}
      {!info.until&&(active||lan?.unavailable)&&<details className="wifi-guide"><summary>Manage Wi-Fi access</summary>
        <p>Turning off access disconnects Wi-Fi browsers. Remove this hub’s certificate on each phone. You’ll need a new certificate to reconnect.</p>
        <button disabled={busy} onClick={()=>confirm==='wifi'?void request('wifiOff'):ask('wifi')}>{confirm==='wifi'?'Confirm turn off':'Turn off Wi-Fi access'}</button></details>}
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
