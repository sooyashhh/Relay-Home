import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ClipReview} from './ClipReview';
import {GateEditor,GateTools} from '../src/GateEditor';
import {fullHeightGate,validGate,type Gate} from '../../../packages/core/src/gate';
import {analyzeRecording,blockSize,parseRecording,sampleMs,scoreEntries,type Recording} from '../../../packages/core/src/recorded-review';

const time=(ms:number)=>Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(1).padStart(4,'0');
const pct=(v:number|null)=>v===null?'—':(100*v).toFixed(1)+'%';
type Source={data:Recording;file:File};
export default function Recorded({connected=false}:{connected?:boolean}){
  const [source,set]=useState<Source>(),[error,warn]=useState(''),[pending,busy]=useState('');
  const token=useRef(0);
  const [first,remember]=useState<File>();
  useEffect(()=>()=>{token.current++;},[]);
  async function select(files:File[]){
    const job=++token.current;
    warn('');
    if(files.length===1&&/\.(mp4|m4v|mov|relay\.json)$/i.test(files[0].name)){
      if(!first||first.name.endsWith('.json')===files[0].name.endsWith('.json')){
        remember(files[0]);return;
      }
      files=[first,files[0]];
    }
    remember(undefined);busy('Checking recording…');
    try{
      const report=files.find(f=>f.name.toLowerCase().endsWith('.relay.json'));
      const file=files.find(f=>/\.(mp4|m4v|mov)$/i.test(f.name));
      if(files.length!==2||!report||!file||report.size>16000000)throw Error('Select the original video and its .relay.json file together.');
      const data=parseRecording(JSON.parse(await report.text()));
      if(!crypto.subtle)throw Error('Open on the laptop or a trusted HTTPS connection.');
      const mismatch='This video and analysis do not match. Choose the original pair.';
      if(file.size!==data.bytes)throw Error(mismatch);
      for(const [i,expected] of data.hashes.entries()){
        if(job!==token.current)return;
        const bytes=await file.slice(i*blockSize,(i+1)*blockSize).arrayBuffer();
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')!==expected)throw Error(mismatch);
        busy('Checking recording · '+Math.round(100*(i+1)/data.hashes.length)+'%');
      }
      if(job===token.current)set({data,file});
    }catch(e){
      if(job===token.current)warn(e instanceof SyntaxError?'The analysis file is unreadable.':(e as Error).message);
    }finally{if(job===token.current)busy('');}
  }
  const picker=useRef<HTMLInputElement>(null);
  return <div className={source?"recorded reviewing":"recorded"}>
    {!source&&<ClipReview connected={connected}/>}
    <div className="section-title"><span className="badge">Recorded · No dispatch</span>
      <h1>Entrance review</h1></div>
    {source?<Player {...source} clear={()=>set(undefined)}/>:<section className="panel intake">
      <h2>Score a previously analyzed video</h2>
      <p>On the laptop, run <b>Review-Hall.cmd</b> and choose a video. Select the analysis file from the folder shown in the launcher.</p>
      <input ref={picker} type="file" hidden multiple accept=".mp4,.m4v,.mov,.json" aria-label="Recording and analysis files"
        onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';if(files.length)void select(files);}}/>
      <button className="main-action" disabled={!!pending} onClick={()=>picker.current?.click()}>{pending||(first?first.name.endsWith('.json')?'Choose original video':'Choose analysis file':'Choose video and analysis')}</button>
      {first&&<button onClick={()=>remember(undefined)}>Start over</button>}
      {pending&&<button onClick={()=>{token.current++;busy('');}}>Cancel</button>}
      {error&&<p role="alert">{error}</p>}
      <small>Choose one file at a time, or use Ctrl to select both together. Video and results stay in this tab. Closing the review releases them.</small>
    </section>}
  </div>;
}

function Player({data,file,clear}:Source&{clear:()=>void}){
  const video=useRef<HTMLVideoElement>(null);
  const [index,move]=useState(0),[gate,change]=useState<Gate>(()=>fullHeightGate());
  const [locked,lock]=useState(false),[editing,edit]=useState(false),[ready,show]=useState(false);
  const [error,warn]=useState(''),[labels,label]=useState(''),[visible,overlay]=useState(true);
  const [reveals,count]=useState(0),[playing,play]=useState(false);
  const duration=data.frames.length*sampleMs;
  useEffect(()=>{
    const el=video.current!,url=URL.createObjectURL(file);el.src=url;
    let tick=0;
    function update(){
      play(!el.paused);
      move(Math.min(data.frames.length-1,Math.floor((el.currentTime*1000+.01)/sampleMs)));
      if(!el.paused)tick=requestAnimationFrame(update);
    }
    function sync(){cancelAnimationFrame(tick);update();}
    el.onplay=el.onpause=el.onseeked=sync;
    return ()=>{
      cancelAnimationFrame(tick);el.onplay=el.onpause=el.onseeked=null;
      el.pause();el.removeAttribute('src');URL.revokeObjectURL(url);
    };
  },[file,data]);
  const result=useMemo(()=>locked?analyzeRecording(data,gate):undefined,[data,gate,locked]);
  const frame=result?.frames[index];
  const events=result?.events??[];
  const seek=(n:number)=>{
    const el=video.current!;
    el.pause();el.currentTime=Math.max(0,Math.min(data.frames.length-1,n))*sampleMs/1000;
  };
  let score:ReturnType<typeof scoreEntries>,invalid='';
  try{score=scoreEntries(labels,events.map(e=>e.ms),duration);}
  catch(e){invalid=(e as Error).message;}
  const extras=[...(score?.extras??[])];
  const flags=events.map(e=>extras[0]===e.ms&&extras.shift()!==undefined);
  const ms=index*sampleMs;
  const selected=events.find(e=>e.ms===ms);
  const open=()=>{
    video.current?.pause();edit(false);lock(true);count(n=>n+1);overlay(true);
  };
  return <div className="columns review-grid">
    <section className="stack">
      <div className="spread"><b>{time(ms)} / {time(duration)}</b>
        <button disabled={editing} aria-pressed={!visible} onClick={()=>overlay(!visible)}>{visible?'Clear view':'Show overlays'}</button></div>
      <div className={'review-film'+(editing?' placing':'')} style={{aspectRatio:data.width+'/'+data.height}}>
        <video ref={video} playsInline muted preload="metadata" aria-label="Local recorded footage"
          onLoadedMetadata={e=>{
            const v=e.currentTarget;
            if(!Number.isFinite(v.duration)||Math.abs(v.duration*1000-duration)>350||
              Math.abs(v.videoWidth/v.videoHeight-data.width/data.height)>.02){
              warn('The playback timing or dimensions do not match. Use a constant-size H.264 MP4.');return;
            }
            show(true);
          }} onError={()=>warn('Playback unavailable. Use an H.264 MP4 and analyze it again.')}/>
        {ready&&!error&&visible&&<GateEditor gate={gate} change={change} locked={!editing}
          points={frame?.points} tentative={frame?.tentative}/>}
      </div>
      {error?<p role="alert">{error}</p>:<>
        <input aria-label="Recording position" type="range" min={0} max={data.frames.length-1} value={index} onChange={e=>seek(+e.target.value)}/>
        <div className="twins">
          <button disabled={!ready||index===0} onClick={()=>seek(index-1)}>−0.2 s</button>
          <button className="main-action" disabled={!ready} onClick={()=>{const v=video.current!;if(v.paused)void v.play().catch(()=>warn('Could not start playback.'));else v.pause();}}>{playing?'Pause':'Play'}</button>
          <button disabled={!ready||index===data.frames.length-1} onClick={()=>seek(index+1)}>+0.2 s</button>
        </div>
        {frame&&<div className="stack decision">
          <b>{selected?'Inward crossing · '+pct(selected.confidence)+' detector score':frame.points.length+' confirmed observations'}</b>
          <small>{frame.tentative.length?'Amber rings indicate uncertain tracks. ':''}The entry rule requires an outside approach, inward crossing of the line and time inside the shaded area. A crossing cannot establish intent.</small>
        </div>}
      </>}
    </section>
    <section className="panel">
      {error?null:!locked?<>
        <h2>Mark the entrance</h2>
        <p>Point the arrow inside. Check the approach and the floor before revealing any predictions.</p>
        <button aria-pressed={editing} disabled={!ready} onClick={()=>{overlay(true);edit(!editing);}}>{editing?'Finish positioning':'Adjust line and zone'}</button>
        <GateTools gate={gate} change={change} locked={false}/>
        <label>Known entries in seconds
          <textarea value={labels} rows={2} maxLength={5000} placeholder="e.g. 4.2, 16.8" onChange={e=>label(e.target.value)}/></label>
        <small>Optional. Enter each inward crossing from your independent review, or type “none” for a negative clip. Blank means unscored.</small>
        {invalid&&<p role="alert">{invalid}</p>}
        <button disabled={!ready||!validGate(gate)||!!invalid} className="main-action" onClick={open}>Reveal analysis</button>
        {reveals>0&&<small>Exploratory replay · You have already seen the predictions.</small>}
      </>:<>
        <h2>{events.length} inward {events.length===1?'crossing':'crossings'}</h2>
        <small>Recorded · Nano CPU · 5 samples/s</small>
        {reveals>1&&<small>Exploratory replay · Predictions previously revealed</small>}
        {score?<><div className="values"><div><b>{pct(score.precision)}</b><small>Precision</small></div><div><b>{pct(score.recall)}</b><small>Recall</small></div></div>
          <p>{score.hits} matched · {score.extras.length} extra · {score.missed.length} missed</p>
          <small>One match per crossing, 0.4 s early to 1.6 s late. A dash means no denominator.</small>
          {!!score.missed.length&&<p>Missed at {score.missed.map(time).join(', ')}</p>}</>:<p>Unscored · No independent entry times supplied.</p>}
        <div className="event-list">{events.map((e,i)=><button key={i} aria-pressed={ms===e.ms} onClick={()=>seek(e.ms/sampleMs)}>
          <span>{time(e.ms)}</span>{flags[i]?'Extra crossing':'Entry '+(i+1)}</button>)}</div>
        <button onClick={()=>{video.current?.pause();lock(false);}}>Review setup</button>
      </>}
      <button className="link" onClick={clear}>Close recording</button>
    </section>
  </div>;
}
