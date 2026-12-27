import React,{useEffect,useRef,useState} from 'react';

// An installed PWA may have a different cookie jar from the system camera's browser.
export function ScanInvite({join}:{join:(nonce:string)=>void}){
  const video=useRef<HTMLVideoElement>(null);
  const [open,show]=useState(false),[error,warn]=useState('');
  useEffect(()=>{
    if(!open)return;
    let ended=false,stream:MediaStream|undefined,tick:number;
    const node=video.current!;
    const stop=()=>{
      ended=true;
      clearInterval(tick);
      stream?.getTracks().forEach(t=>t.stop());
      node.srcObject=null;
    };
    const hide=()=>{if(document.hidden){stop();show(false);}};
    document.addEventListener('visibilitychange',hide);
    const limit=setTimeout(()=>{stop();show(false);warn('Scan timed out. Ask for a new QR code.');},90000);
    async function scan(){
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});
        if(ended){stop();return;}
        node.srcObject=stream;
        await node.play();
        const {default:decode}=await import('jsqr');
        if(ended)return;
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
        const size=canvas.width=canvas.height=480;
        tick=window.setInterval(()=>{
          const w=node.videoWidth,h=node.videoHeight,side=Math.min(w,h);
          if(!side||node.readyState<2||ended)return;
          ctx.drawImage(node,(w-side)/2,(h-side)/2,side,side,0,0,size,size);
          const value=decode(ctx.getImageData(0,0,size,size).data,size,size)?.data;
          if(!value)return;
          const prefix=location.origin+'/home/#join=';
          const nonce=value.slice(prefix.length);
          if(!value.startsWith(prefix)||!/^[a-f0-9]{64}$/.test(nonce)){
            warn('Use the code from this laptop’s Home app & browser access screen.');return;
          }
          stop();show(false);join(nonce);
        },220);
      }catch{
        if(ended)return;
        stop();show(false);warn('Allow camera access for Relay Home or scan using the phone’s Camera app.');
      }
    }
    void scan();
    return ()=>{clearTimeout(limit);document.removeEventListener('visibilitychange',hide);stop();};
  },[open,join]);
  return <>
    {open?<><video style={{width:'100%',aspectRatio:'1',objectFit:'cover',borderRadius:18}} muted playsInline ref={video}/>
      <small>Centre the laptop code. Video stays on this phone.</small>
      <button onClick={()=>show(false)}>Cancel scan</button></>:
      <button className="main-action" onClick={()=>{warn('');show(true);}}>Scan laptop QR</button>}
    {error&&<small role="alert">{error}</small>}
  </>;
}
