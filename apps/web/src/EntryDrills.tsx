import {useEffect,useRef,useState,type ReactNode} from 'react';
import {assessPerimeter,perimeterFacts,type PerimeterAction,type Sample,type Snapshot} from '@relay/core';
import {Studio} from './Studio';
import {Icon} from './HomeTour';
import './entry-drills.css';

type Move=PerimeterAction|'decide';
type Drill={title:string;hint:string;hour:number;steps:Move[]};
// Only this examiner view knows which sequence was selected. Each move requests
// one sensor observation. No outcome or identity label is sent to the engine.
const drills:Drill[]=[
  {title:'Visitor at the door',hint:'A relative rings. You decide whether to confirm them.',hour:18,
    steps:['approach','ring','decide']},
  {title:'Forced front door',hint:'Impacts, latch damage and a crossing',hour:2,
    steps:['approach','strike','strike','damage','forceOpen','crossDoor','shut']},
  {title:'Window entry',hint:'A window slides open. The front door stays shut.',hour:2,
    steps:['atWindow','slide','crossWindow','seal']},
  {title:'Broken glass',hint:'Glass damage before a window crossing',hour:19,
    steps:['atWindow','shatter','hold','crossWindow']},
  {title:'Attempted break-in',hint:'The visitor retreats after damaging the lock.',hour:21,
    steps:['approach','strike','damage','leave']},
  {title:'One approval, two people',hint:'Someone follows an approved guest inside.',hour:18,
    steps:['approach','ring','verify','release','crossDoor','follow','shut']},
  {title:'Door left open',hint:'An inside release, then an open contact',hour:12,
    steps:['insideOpen','hold','hold','hold','hold','hold','shut']},
  {title:'Unverified crossing',hint:'A visitor enters through an already open door.',hour:18,
    steps:['insideOpen','approach','crossDoor','shut']},
  {title:'A knock and departure',hint:'A single vibration with no damage',hour:23,
    steps:['approach','strike','hold','leave']},
  {title:'Contact failure',hint:'Loss of window telemetry and reconnection',hour:14,
    steps:['dropContact','hold','restoreContact']},
  {title:'Expired approval',hint:'A visitor waits beyond the admission period.',hour:18,
    steps:['approach','ring','verify','hold','hold','hold','hold','hold','hold','decide']},
  {title:'Choose each event',hint:'Operate the contacts one step at a time.',hour:2,steps:[]},
];
const titles:Record<PerimeterAction,string>={
  approach:'Visitor approaches',ring:'Ring bell',verify:'Confirm visitor',decline:'Decline access',
  leave:'Visitor leaves',strike:'Door impact',damage:'Latch damage',release:'Admit visitor',
  forceOpen:'Door gives way',crossDoor:'Enter through door',follow:'Second person enters',shut:'Close door',
  atWindow:'Approach window',slide:'Open window',shatter:'Glass breaks',crossWindow:'Enter through window',
  seal:'Close window',dropContact:'Lose sensor',restoreContact:'Restore sensor',repair:'Repair damage',
  exit:'Visitors exit',insideOpen:'Open from inside',hold:'Wait 1 second',
};
function available(s:Sample){
  const p=s.perimeter!,open=s.household?.doorOpen;
  const a:PerimeterAction[]=[];
  if(p.visitor==='away')a.push('approach','atWindow');
  if(p.visitor==='door'){
    if(open)a.push('crossDoor');
    else if(p.lock==='damaged')a.push('forceOpen');
    else{
      if(p.access==='verified'&&s.seq-p.approvalAt<5)a.push('release');
      a.push('ring','verify','decline','strike','damage');
    }
    a.push('leave');
  }
  if(p.visitor==='window'){
    if(p.contact){
      if(p.window==='closed')a.push('slide','shatter');
      else a.push('crossWindow');
    }
    a.push('leave');
  }
  if(open){
    if(p.entry==='door'&&!p.extra)a.push('follow');
    if(p.visitor==='inside')a.push('exit');
    a.push('shut');
  }else if(p.lock==='secure'||p.visitor==='inside')a.push('insideOpen');
  if(p.window==='open'&&p.contact)a.push('seal');
  if(p.visitor==='away'&&!open&&(p.lock==='damaged'||p.window==='broken'))a.push('repair');
  a.push(p.contact?'dropContact':'restoreContact','hold');
  return a;
}

type Props={
  snap:Snapshot;busy:boolean;online:boolean;dark:boolean;expanded:boolean;message:string;
  act:(action:string,fields?:object)=>Promise<void>;other:()=>void;receipts:ReactNode;
};
export function EntryDrills({snap,busy,online,dark,expanded,message,act,other,receipts}:Props){
  const {samples,status,runId}=snap;
  const last=samples.at(-1),p=last?.perimeter;
  const [plan,setPlan]=useState<Drill>();
  const [running,play]=useState(false);
  const [choosing,menu]=useState(!p);
  const [manual,control]=useState(!!p);
  const [reviewing,review]=useState(false);
  const issued=useRef('');
  const paused=status==='paused'&&!!p;
  const disabled=busy||!online;
  const next=plan?.steps[samples.length-1];
  const finding=assessPerimeter(samples);
  const incident=snap.incidents.at(-1);
  function start(d:Drill){
    issued.current='';setPlan(d);menu(false);control(!d.steps.length);play(!!d.steps.length);
    void act('lab',{hour:d.hour,perimeter:true});
  }
  function send(operation:PerimeterAction){
    if(disabled||!paused||reviewing)return;
    issued.current=runId+':'+last!.seq;
    void act('step',{seq:last!.seq,operation});
  }
  useEffect(()=>{
    if(disabled||reviewing||!running||manual||!paused||!next||next==='decide'||message)return;
    const step=next;
    const timer=setTimeout(()=>{if(issued.current!==runId+':'+last!.seq)send(step);},1550);
    return ()=>clearTimeout(timer);
  },[disabled,reviewing,running,manual,paused,next,runId,last?.seq,message]);
  useEffect(()=>{if(message||!online||reviewing)play(false);},[message,online,reviewing]);
  const decide=(verified:boolean)=>{
    const rest:Move[]=verified?['verify','release','crossDoor','shut']:['decline','leave'];
    setPlan({...plan!,steps:[...plan!.steps.slice(0,samples.length-1),...rest]});
    play(true);
  };
  const choose=choosing&&!paused||!p;
  const live=paused&&!manual&&next!=='decide'?next:undefined;
  const eventLog=samples.flatMap((s,i)=>{
    const f=assessPerimeter(samples.slice(0,i+1));
    if(!f)return [];
    const before=samples[i-1];
    if(i&&f.title===assessPerimeter(samples.slice(0,i))?.title&&perimeterFacts(before)===perimeterFacts(s))return [];
    return [{time:s.simMs/1000,title:f.title,seq:s.seq}];
  });
  return <main className="hands entry-drills">
    <div className="demo-heading">
      <div><span className="eyebrow">Simulation · Entry security</span><h1>{choose?'Choose a scenario':plan?.title??'Entry drill'}</h1></div>
      <div className="studio-entry">
        {!paused&&<button disabled={disabled} onClick={other}>Other drills</button>}
        {!choose&&!paused&&<button disabled={disabled} onClick={()=>menu(true)}>New scenario</button>}
        {paused&&<button disabled={disabled} onClick={()=>{play(false);void act('end');}}>Finish drill</button>}
      </div>
    </div>
    {message&&<p role="alert">{message}</p>}
    {choose?<><p className="case-lead">Start a 3D drill or choose each event yourself. You can pause and change what happens next.</p>
      <div className="case-list">{drills.map((d,i)=>
        <button key={d.title} disabled={disabled} onClick={()=>{review(false);start(d);}}>
          <span className="case-icon"><Icon name={(['people','shelf','fit','fit','alert','people','clock','shelf','activity','panel','clock','play'] as const)[i]} size={22}/></span>
          <span><b>{d.title}</b><small>{d.hint}</small></span><Icon name="chevron" size={18}/>
        </button>)}</div>
      <p className="case-lead">These are virtual contacts. No camera is used and no real calls are made.</p>
    </>:<Studio expanded={expanded} snap={snap} dark={dark} online={online} onReview={review}
        exam={{sensor:'shelf',choose:()=>{},locked:true,busy,waiting:false,submit:()=>{}}}
        lab={{step:()=>{},branch:seq=>{play(false);control(true);setPlan(undefined);void act('branch',{seq});}}}>
      <section className="demo-desk entry-desk">
        <div className="demo-body">
          <span className="eyebrow">{String(last!.household!.hour).padStart(2,'0')}:00 · {paused?live&&running?'Playing':'Paused':'Finished'} · {last!.simMs/1000} s</span>
          <div className={'finding '+finding!.status} aria-live="polite">
            <strong>{finding!.status==='alert'?'Alert':finding!.status==='review'?'Review':'Observation'}</strong>
            <h2>{finding!.title}</h2><p>{finding!.detail}</p>
          </div>
          <div className="contacts-grid">{[['Door',last!.household?.doorOpen?'Open':'Closed'],['Lock',p!.lock],
            ['Window',p!.contact?p!.window:'Unknown'],['Inside',String(last!.household?.occupants)]].map(([label,value])=>
              <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
          {paused&&next==='decide'&&!manual?<div className="decision">
            <p>Has the resident independently confirmed this relative?</p>
            <button disabled={disabled} className="primary" onClick={()=>decide(true)}>Yes, admit one person</button>
            <button disabled={disabled} onClick={()=>decide(false)}>No, keep the door closed</button>
          </div>:paused?<div className="decision">
            {live&&<>
              <button className="primary" disabled={disabled} onClick={()=>{issued.current='';play(!running);}}>
                {running?'Pause drill':'Continue drill'}</button>
              {!running&&<button disabled={disabled} onClick={()=>send(live)}>Next · {titles[live]}</button>}
            </>}
            {!manual&&!live&&<button className="primary" disabled={disabled} onClick={()=>{menu(true);play(false);void act('end');}}>Finish and choose another</button>}
            {!manual?<button disabled={disabled} onClick={()=>{control(true);play(false);}}>Choose next event</button>:
              <div className="manual-events">{available(last!).map(op=><button key={op} disabled={disabled} onClick={()=>send(op)}>{titles[op]}</button>)}</div>}
          </div>:<p>Drag the timeline to review the evidence or branch before the first alert.</p>}
          {incident&&<div className="incident-note"><b>{incident.recoveredSeq?'Recovered at '+(incident.recoveredSeq-1)+' s':'Alert opened at '+(incident.detectedSeq-1)+' s'}</b>
            <p>{incident.evidence}</p>{receipts}</div>}
          <details><summary>Event history</summary>{eventLog.map(e=><p key={e.seq}>{e.time} s · {e.title}</p>)}</details>
        </div>
      </section>
    </Studio>}
  </main>;
}
