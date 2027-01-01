import React,{useEffect,useRef,useState} from 'react';
import {checks,type Check} from '../../../packages/core/src/cctv-review';
import {defaultZone,watchLabels,modeHelp} from '../../../packages/core/src/watch';
import {profiles,type Profile,shouldCapture} from '../../../packages/core/src/protection';
import {fullHeightGate,validGate} from '../../../packages/core/src/gate';
import {describeEvent} from '../../../packages/core/src/incident-review';
import {GateEditor,GateTools} from '../src/GateEditor';
import {Area} from './PhoneCamera';
import {scanClip,type Result} from './clip-scan';
import './clip.css';

const clock=(ms:number)=>Math.floor(ms/60000)+':'+(Math.floor(ms%60000/100)/10).toFixed(1).padStart(4,'0');
const empty:Result={ms:0,samples:0,points:[],events:[]};
type Props={token?:string;connected:boolean};
export function ClipReview(props:Props){
  const [file,select]=useState<File>();
  const picker=useRef<HTMLInputElement>(null);
  return <section className="clip" aria-label="Recorded CCTV test">
    <div className="clip-top"><span>Recorded CCTV</span><b>Test only · No dispatch</b></div>
    {file?<Clip key={file.lastModified} {...props} file={file} clear={()=>select(undefined)}/>:<>
      <h2>Test a recording</h2>
      <p>Choose a video and check when Relay Home would warn you. Live cameras and alert recipients stay separate.</p>
      <input ref={picker} type="file" hidden aria-label="CCTV video" accept="video/*,.mp4,.mov,.m4v,.webm,.mkv,.avi"
        onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)select(f);}}/>
      <button className="clip-go" onClick={()=>picker.current?.click()}>Choose CCTV video</button>
      <small>One video, no analysis file needed. H.264 MP4 works best. Use footage you have permission to review.</small>
    </>}
  </section>;
}

function Clip({file,clear,connected,token}:Props&{file:File;clear:()=>void}){
  const player=useRef<HTMLVideoElement>(null),job=useRef<AbortController|null>(null);
  const [duration,loaded]=useState(0),[aspect,ratio]=useState(16/9),[start,from]=useState(0),[stop,to]=useState(0);
  const [mode,choose]=useState<Check>('whole'),[zone,move]=useState(defaultZone),[gate,change]=useState(()=>fullHeightGate());
  const [profile,setProfile]=useState<Profile>('Away'),[visitor,allow]=useState(false);
  const [people,detect]=useState(false),[family,match]=useState(false),[fall,checkFall]=useState(false);
  const [error,warn]=useState(''),[running,run]=useState(false),[done,finish]=useState(false);
  const [result,update]=useState(empty),[selected,pick]=useState(-1),[editing,edit]=useState(false);
  const [ack,mark]=useState<number[]>([]),[tone,ring]=useState(false);
  const entry=mode==='entry',ai=entry||people,regional=!entry&&mode!=='whole';
  const event=result.events[selected],total=Math.ceil((stop-start)/200);
  const audio=useRef<AudioContext|null>(null);
  useEffect(()=>{
    const el=player.current!,url=URL.createObjectURL(file);el.src=url;
    return ()=>{job.current?.abort();void audio.current?.close();el.pause();el.removeAttribute('src');el.load();URL.revokeObjectURL(url);};
  },[file]);
  function reset(){
    job.current?.abort();job.current=null;run(false);finish(false);update(empty);mark([]);pick(-1);warn('');edit(false);
    if(player.current){player.current.pause();player.current.currentTime=start/1000;}
  }
  async function test(){
    if(job.current||!player.current)return;
    reset();
    const controller=new AbortController();job.current=controller;run(true);
    let count=0;
    try{
      if(tone){audio.current??=new AudioContext();await audio.current.resume();}
      await scanClip(player.current,{token,mode,profile,gate,zone,start,stop,ai,family:ai&&family&&!!token,
        fall:ai&&fall,visitor:mode==='door'&&visitor},controller.signal,r=>{
        if(controller.signal.aborted)return;
        update(r);
        if(r.events.length>count){
          pick(r.events.length-1);
          if(tone&&audio.current&&r.events.slice(count).some(e=>e.kind!=='expected'&&e.kind!=='familySeen')){
            const ctx=audio.current,node=ctx.createOscillator(),gain=ctx.createGain();
            node.frequency.value=720;gain.gain.value=.06;node.connect(gain).connect(ctx.destination);
            node.start();node.stop(ctx.currentTime+.18);
          }
          count=r.events.length;
        }
      });
      if(!controller.signal.aborted){
        finish(true);pick(-1);
        player.current?.scrollIntoView({block:'nearest'});
      }
    }catch(e){if(!controller.signal.aborted){warn((e as Error).message);update(empty);pick(-1);}}
    finally{if(job.current===controller){job.current=null;run(false);}}
  }
  const info=entry?'Point the arrow into the shaded area. Include the floor on both sides.':
    mode==='whole'?'Checks sustained movement across the entire frame, including corners.':
    modeHelp[mode]+' Tap the video to place the box.';
  const latest=result.events.at(-1);
  return <div className="clip-layout">
    <div className="clip-stack">
      <div className={'clip-video'+(editing?' adjusting':'')} style={{aspectRatio:aspect}}>
        <video ref={player} playsInline muted controls={!running&&!editing} preload="auto" aria-label="Recorded CCTV footage"
          onPlay={e=>{if(job.current||editing)e.currentTarget.pause();}}
          onLoadedMetadata={e=>{
            const v=e.currentTarget;
            if(!Number.isFinite(v.duration)||v.duration<=0||!v.videoWidth){warn('Use a local MP4 with a known duration.');return;}
            ratio(v.videoWidth/v.videoHeight);loaded(Math.ceil(v.duration*1000));to(Math.min(1800000,Math.ceil(v.duration*1000)));
          }}
          onError={()=>{job.current?.abort();job.current=null;run(false);loaded(0);warn('This browser cannot decode the recording. Export H.264 MP4 from your recorder and try again.');}}/>
        {duration>0&&entry&&<GateEditor gate={gate} change={change} locked={!editing}/>}
        {duration>0&&regional&&(editing?<Area zone={zone} move={move}/>:<span className="clip-outline"
          style={{left:zone.x*100+'%',top:zone.y*100+'%',width:zone.width*100+'%',height:zone.height*100+'%'}}/>)}
      </div>
      {editing&&entry&&<GateTools gate={gate} change={change} locked={false}/>}
      {editing&&regional&&<label>Area size<input type="range" min="15" max="85" value={Math.round(zone.width*100)}
        onChange={e=>{const n=Number(e.target.value)/100;move({x:Math.max(0,Math.min(1-n,zone.x+(zone.width-n)/2)),
          y:Math.max(0,Math.min(1-n,zone.y+(zone.height-n)/2)),width:n,height:n});}}/></label>}
      {duration>0&&<div className="clip-row"><span>{clock(start)} – {clock(stop)}</span>
        {!running&&!done&&<button onClick={()=>{const v=player.current!;v.pause();const ms=Math.round(v.currentTime*1000);
          from(ms);to(Math.min(ms+1800000,duration));}}>Start here</button>}
      </div>}
      {running&&<><progress aria-label="Recording progress" value={result.samples} max={Math.max(total,1)}/>
        <small>Scanning {clock(result.ms)} · {result.samples} / {total} samples{ai?' · '+result.points.length+' detected':''}</small>
        {latest&&<div className="clip-alert" role="status">Test · {clock(latest.ms)} · {watchLabels[latest.kind]}</div>}</>}
      {error&&<p role="alert">{error}</p>}
      {event&&done&&<div className="clip-alert"><b>{clock(event.ms)} · {watchLabels[event.kind]}</b>
        <p>{describeEvent(event.kind).reason}</p>
        {event.track!==undefined&&<small>Track {event.track} · {Math.round(100*event.confidence!)}% person score</small>}
        <small>{shouldCapture('priority',event.kind)?'Eligible for a live snapshot. ':''}Test only. Nothing sent or saved.</small>
        <button disabled={ack.includes(selected)} onClick={()=>mark([...ack,selected])}>{ack.includes(selected)?'Acknowledged':'Acknowledge test'}</button>
      </div>}
    </div>
    <div className="clip-stack">
      {!done&&!running&&duration>0&&<>
        <label>Watch for<select value={mode} onChange={e=>{choose(e.target.value as Check);edit(false);}}>
          {(Object.keys(checks) as Check[]).map(k=><option key={k} disabled={k==='entry'&&!connected} value={k}>{checks[k]}</option>)}
        </select></label>
        <small>{info}</small>
        {mode!=='whole'&&<button onClick={()=>{player.current!.pause();edit(!editing);}}>{editing?'Finish positioning':entry?'Edit entrance':'Position area'}</button>}
        {mode==='door'&&<label><input type="checkbox" checked={visitor} onChange={e=>allow(e.target.checked)}/> Allow one visitor in the first 30 seconds</label>}
        {connected&&!entry&&<label><input type="checkbox" checked={people} onChange={e=>detect(e.target.checked)}/> Also check people and repeat visits</label>}
        {!connected&&<small>Open this test on the connected Windows hub for person detection and inward entry.</small>}
        {ai&&<small>AI sends sampled frames to your Windows hub. Keep this tab open. For long videos, choose the file on the laptop to avoid heavy Wi-Fi use.</small>}
        <details><summary>Timing, alerts &amp; privacy</summary>
          <label>End time in seconds<input type="number" min={(start+1)/1000} max={Math.min(duration,start+1800000)/1000} step=".001" value={stop/1000} onChange={e=>to(Math.round(Number(e.target.value)*1000))}/></label>
          <small>Up to 30 minutes per scan. Choose a still starting view with the item present or the opening closed.</small>
          <label>Protection<select value={profile} onChange={e=>setProfile(e.target.value as Profile)}>{profiles.map(p=><option key={p}>{p}</option>)}</select></label>
          {ai&&token&&<label><input type="checkbox" checked={family} onChange={e=>match(e.target.checked)}/> Family hints &amp; replay checks with consent</label>}
          {ai&&<label><input type="checkbox" checked={fall} onChange={e=>checkFall(e.target.checked)}/> Possible falls</label>}
          <label><input type="checkbox" checked={tone} onChange={e=>ring(e.target.checked)}/> Play a short test tone on this device</label>
          <small>Recorded faces cannot prove liveness. No enrollment, snapshots, messages or real alarms.</small>
        </details>
        {stop<=start||stop>duration||stop-start>1800000?<small role="alert">Choose an end time after the start, within the video and at most 30 minutes later.</small>:null}
        <button className="clip-go" disabled={editing||ai&&!connected||entry&&!validGate(gate)||stop<=start||stop>duration||stop-start>1800000} onClick={()=>void test()}>Run test</button>
      </>}
      {running&&<><h2>{checks[mode]}</h2><p>Processing recorded footage. Alerts stay in this test.</p><button onClick={reset}>Cancel test</button></>}
      {done&&<>
        <small>{checks[mode]} · {result.samples} samples at 5 Hz</small>
        <h2 role="status">{result.events.length} test {result.events.length===1?'event':'events'}</h2>
        <p>{latest?'Select a time to review the recorded frame.':'No event met the selected rules. This does not establish that the scene was safe.'}</p>
        <div className="clip-events">{result.events.map((e,i)=><button key={i} aria-pressed={selected===i}
          onClick={()=>{const v=player.current!;v.pause();v.currentTime=e.ms/1000;pick(i);v.scrollIntoView({block:'center'});}}>
          <time>{clock(e.ms)}</time>{watchLabels[e.kind]}{ack.includes(i)?' ✓':''}</button>)}</div>
        <small>Repeated signals are grouped by type. Each confirmed inward crossing appears separately.</small>
        <button className="clip-go" onClick={reset}>Test another mode</button>
      </>}
      <button className="clip-close" onClick={clear}>Close video</button>
    </div>
  </div>;
}
