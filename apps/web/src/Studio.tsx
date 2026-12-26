import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  apartment, branchLoads, circuitSummary, hazardNames, rooms, visibleContacts, watts, smokeLimit,
  entryComparison, latestEntry, timeline, assessPerimeter,perimeterFacts,
  type DemoSensor, type LabAction, type Sample, type Incident, type Snapshot,
} from '@relay/core';
import { Plan } from './Plan';
import { Icon } from './HomeTour';
import { apartmentView, day, night, type Room, type Target, type ObjectId } from './home/scene';

const stations={
  shelf:{name:'Entry',title:'Door & shelf',room:'living',x:.42,z:3.55},
  panel:{name:'Power',title:'Electrical panel',room:'living',x:.36,z:4.45},
  smoke:{name:'Smoke',title:'Kitchen sensors',room:'kitchen',x:6.87,z:6.76},
} as const;
const sensors=Object.keys(stations) as DemoSensor[];
const actions={
  shelf:[['Return item',true],['Leave empty',false]],
  panel:[['Fault off',false],['Fault on',true]],
  smoke:[['Send 44',44],['Send 45',45]]
} as const;
function flag(b:boolean|undefined|null, yes:string,no:string){return b==null?'—':b?yes:no;}
function read(sensor:DemoSensor,s?:Sample){
  if(sensor==='shelf')return flag(s?.itemPresent,'Present','Absent');
  if(sensor==='panel')return s?.circuit?.voltageV==null?'—':s.circuit.voltageV+' V';
  return s?.smokeIndex??'—';
}
function source(i:Incident):DemoSensor{
  switch(i.kind){
    case 'perimeter': case 'entry': case 'distress': case 'fall': return 'shelf';
    case 'overload': case 'fault': case 'fluctuation':return 'panel';
    default:return 'smoke';
  }
}

export function Signal({sensor,samples}:{sensor:DemoSensor;samples:Sample[]}){
  const series=samples.slice(-20);
  const s=series.at(-1);
  const bars=series.map(sample=>sensor==='smoke'?sample.smokeIndex:
    sensor==='panel'?sample.circuit?.voltageV:sample.itemPresent==null?null:Number(sample.itemPresent));
  const max=sensor==='panel'?280:sensor==='shelf'?1:100;
  return <div className="signal">
    <div><small>{sensor==='panel'?'Supply':sensor==='shelf'?'Shelf item':'Smoke index'}</small><strong>{read(sensor,s)}</strong></div>
    <svg viewBox="0 0 200 46" preserveAspectRatio="none" role="img" aria-label={'Latest readings, oldest first. '+bars.map(n=>n??'unknown').join(', ')}>
      {sensor==='smoke'&&<path d="M0 23H200" strokeDasharray="3 4" stroke="currentColor" opacity=".58"/>}
      {bars.map((n,i)=>{
        const h=n==null?2:Math.max(3,Math.min(40,n*40/max));
        return <rect key={i} x={i*10+1} y={41-h} rx="2" width="7" height={h}
          fill={n==null?'#97a4a3':sensor==='smoke'?n>=smokeLimit?'#ed8044':'currentColor':n===0?'#ed8044':'currentColor'}
          opacity={i===bars.length-1?1:.57}/>;
      })}
    </svg>
    <small>{sensor==='panel'?s?.circuit?circuitSummary(s.circuit):'Waiting for the panel':
      sensor==='shelf'?'Door '+flag(s?.household?.doorOpen,'open','closed')+' · '+(s?.household?.occupants??'—')+' inside':
      (s?.temperatureC??'—')+' °C · Gas index '+(s?.gasIndex??'—')}</small>
  </div>;
}

type Props={
  expanded:boolean; snap:Snapshot; dark:boolean; online:boolean;
  onReview?:(reviewing:boolean)=>void;
  review?:{index:number|null;archived:boolean;seek:(i:number|null)=>void;leave:()=>void};
  lab?:{step:(operation:LabAction)=>void;branch:(seq:number)=>void};
  exam?:{sensor:DemoSensor;choose:(sensor:DemoSensor)=>void;locked:boolean;busy:boolean;
    waiting:boolean;submit:(value:number|boolean)=>void};
  children?:ReactNode;
};

export function Studio({snap,dark,expanded,exam,online,children,lab,review,onReview}:Props){
  const saved=!!review?.archived;
  const [view,setView]=useState<'photo'|'orbit'|'flat'>(expanded&&review?.index==null&&!snap.samples[0]?.perimeter?'photo':'orbit');
  const [failed,setFailed]=useState(false);
  const [target,setTarget]=useState<Target>('home');
  const [local,setLocal]=useState<DemoSensor>('smoke');
  const [trail,toggleTrail]=useState(true);
  const [cursor,seek]=useState<{run:string;seq:number}|null>(null);
  const [playing,play]=useState(false);
  const [rate,setRate]=useState(1);
  const mount=useRef<HTMLDivElement>(null);
  const model=useRef<ReturnType<typeof apartmentView>|null>(null);
  const {samples,incidents,status,runId}=snap;
  const index=review?Math.min(review.index??-1,samples.length-1):
    cursor?.run===runId?samples.findIndex(s=>s.seq===cursor.seq):-1;
  const replay=index>=0;
  const prefix=replay?samples.slice(0,index+1):samples;
  const sample=prefix.at(-1);
  const contacts=sample?.perimeter;
  const finding=assessPerimeter(prefix);
  const atWindow=contacts&&(contacts.visitor==='window'||contacts.entry==='window'||contacts.window!=='closed'||!contacts.contact);
  useEffect(()=>{onReview?.(replay);},[replay,onReview]);
  const incident=incidents.filter(i=>sample&&i.detectedSeq<=sample.seq).at(-1);
  const alarm=incident&&(incident.recoveredSeq===null||incident.recoveredSeq>sample!.seq)?incident:undefined;
  const liveAlarm=saved?undefined:incidents.find(i=>i.recoveredSeq===null);
  const entry=saved?latestEntry(prefix,index):undefined;
  const inferred:DemoSensor=sample?.circuit?.voltageV===0?'panel':
    sample?.activity||sample?.household?.doorOpen||sample?.itemPresent===false||entry?'shelf':'smoke';
  const sensor=exam?.sensor??(saved&&target==='home'?(incident?source(incident):inferred):local);
  const room=rooms.find(r=>r.id===target);
  const layer=alarm&&!lab?source(alarm):sensor;
  const showPower=layer==='panel'&&!!sample?.circuit;
  const choosing=exam?.waiting&&!replay;
  const disabled=!online||exam?.busy;
  const last=samples.at(-1);
  const reading=sample?.household;
  const working=lab&&status==='paused'&&!replay;
  const operations:[LabAction,string][]=sensor==='shelf'?[
    reading?.doorOpen?['close','Close door']:['open','Open door'],
    ...(reading?.doorOpen&&reading.occupants===1?[['enter','Walk in'] as [LabAction,string]]:[]),
    sample?.itemPresent?['take','Take parcel']:['return','Return parcel'],
  ]:sensor==='smoke'?[['smoke','Add smoke'],['heat','Raise heat'],['gas','Add gas'],['vent','Clear air']]:
    [['cut','Outage'],['fault','Fault'],['load','Overload'],['restore','Restore']];
  const visibleAlert=alarm?.kind?hazardNames[alarm.kind]:'Kitchen smoke';
  const focus=(id:Target)=>{
    setTarget(id);
    if(view==='photo'&&!failed){setView('orbit');}
    else model.current?.focus(id);
  };
  const pick=(id:DemoSensor)=>{
    if(!replay&&exam&&!exam.locked)exam.choose(id);
    setLocal(id);focus(id);
  };
  const selectRoom=(id:Room|ObjectId)=>{
    if(contacts&&(id==='door'||id==='window'||id==='parcel'||id==='breaker'||id==='hob')){
      focus(id==='window'?'window':'doorway');return;
    }
    if(id==='window')return;
    if(id==='parcel'||id==='door'||id==='hob'||id==='breaker'){
      const key=id==='hob'?'smoke':id==='breaker'?'panel':'shelf';
      pick(key);
      if(working&&!disabled){
        if(id==='door')lab.step(reading?.doorOpen?'close':'open');
        if(id==='parcel')lab.step('take');
        if(id==='hob')lab.step('smoke');
      }
      return;
    }
    if(id==='kitchen'||id==='living'){
      const key=id==='kitchen'?'smoke':'shelf';
      if(!replay&&exam&&!exam.locked)exam.choose(key);
      setLocal(key);
    }
    focus(id);
  };
  const latest=useRef(selectRoom);latest.current=selectRoom;
  const pending=useRef(target);pending.current=target;
  useLayoutEffect(()=>{
    if(!mount.current||view==='flat')return;
    const scene=apartmentView(mount.current,dark,view==='photo',id=>latest.current(id),()=>setFailed(true));
    model.current=scene;
    if(pending.current!=='home')scene.focus(pending.current);
    return ()=>{scene.dispose();model.current=null;};
  },[view,dark]);
  useLayoutEffect(()=>{model.current?.update(sample,!replay||playing);},[sample,view,dark,replay,playing]);
  useLayoutEffect(()=>model.current?.layout());
  function go(i:number){
    play(false);
    if(review){
      if(i<0)review.leave();
      else if(samples[i])review.seek(i);
      return;
    }
    const s=samples[i];
    seek(s?{run:runId,seq:s.seq}:null);
  }
  useEffect(()=>{
    play(false);seek(null);
    if(status==='routine'&&target!=='home')focus('home');
    if(lab&&status==='paused'&&samples.length===1&&!contacts)focus('shelf');
  },[runId]);
  useEffect(()=>{
    if(contacts)focus(atWindow?'window':'doorway');
  },[runId,!!contacts,!!atWindow]);
  useEffect(()=>{
    if(!playing)return;
    if(!replay||index>=samples.length-1){play(false);return;}
    const next=samples[index+1].seq;
    const delay=review?(samples[index+1].simMs-samples[index].simMs)/rate:720;
    const timer=setTimeout(()=>{
      if(review)review.seek(index+1);
      else seek({run:runId,seq:next});
    },Math.max(100,delay));
    return ()=>clearTimeout(timer);
  },[playing,replay,runId,index,samples[index+1]?.seq,rate,review?.seek]);
  // Only a newly announced incident can redirect the camera. Scrubbing never sends commands.
  const known=useRef('');
  useEffect(()=>{
    if(!liveAlarm||known.current===liveAlarm.id)return;
    known.current=liveAlarm.id;
    if(review&&replay)return;
    go(-1);setLocal(source(liveAlarm));
    if(lab&&exam)exam.choose(source(liveAlarm));
    focus(contacts?atWindow?'window':'doorway':liveAlarm.kind==='fall'||liveAlarm.kind==='distress'?'living':source(liveAlarm));
  },[liveAlarm?.id]);
  useEffect(()=>{
    if(exam?.waiting){go(-1);focus(exam.sensor);}
  },[exam?.waiting]);
  useEffect(()=>{
    if(!exam)return;
    if(view!=='flat'&&sensor!==local&&(!exam.locked||status==='running')){
      setLocal(sensor);focus(sensor);
    }
  },[sensor]);
  const labels=exam&&!replay;
  const selected=room?.name??(target==='home'?'Whole home':target==='window'?'Living room window':target==='doorway'?'Front door':stations[target as DemoSensor]?.title);
  const power=sample?.circuit;
  const moves=reading?.residents.map((_,i)=>prefix.slice(-12).flatMap(s=>{
    const p=s.household?.residents[i];return p?[p.x+','+p.z]:[];
  }).join(' '));
  const station=room?.id==='kitchen'?'smoke':room?.id==='living'?'shelf':
    target==='panel'||target==='shelf'||target==='smoke'?target:layer;
  const viewOnly=!exam||replay;
  const live=online&&(status==='running'||status==='routine')&&!replay;
  const moment=saved?(online?'Saved replay':'Offline replay'):!online?'Disconnected':replay?'Replay':working?'Manual steps':choosing?'Waiting for you':
    status==='ended'?'Drill ended':status==='paused'?'Paused':status==='running'?'Live drill':'Home overview';
  const showRoutes=trail;
  const roomReadout=room&&reading?reading.residents.filter(p=>p.place===room.id).length:undefined;
  const events=saved?timeline(snap,index).filter(e=>!e.id.includes('/inbox')&&!e.id.includes('/call')):[];
  if(saved)for(let i=1;i<prefix.length;i++){
    const prev=prefix[i-1],now=prefix[i];
    const add=(label:string)=>events.push({id:label+now.seq,index:i,time:now.simMs/1000,label});
    const finding=assessPerimeter(prefix.slice(0,i+1));
    if(finding&&finding.title!==assessPerimeter(prefix.slice(0,i))?.title)add(finding.title);
    if(now.household&&prev.household&&now.household.doorOpen!==prev.household.doorOpen)
      add(now.household.doorOpen?'Door opened':'Door closed');
    if(now.itemPresent!=null&&prev.itemPresent!=null&&now.itemPresent!==prev.itemPresent)
      add(now.itemPresent?'Parcel returned':'Parcel removed');
    if(now.circuit&&prev.circuit&&now.circuit.voltageV!=null&&prev.circuit.voltageV!=null&&
      (now.circuit.voltageV===0)!==(prev.circuit.voltageV===0))add(now.circuit.voltageV===0?'Supply lost':'Supply restored');
  }
  const inspected=station;
  return <div className={'demo-grid studio-grid'+(saved?' recorded':'')}>
    <section className="demo-house scene-house" aria-label="Resident view of the apartment">
      <div className="demo-caption">
        <strong className={alarm?'attention':''}>{alarm&&working?'Drill alert':moment}</strong>
        <div className="scene-mode">
          <button aria-pressed={view!=='flat'} onClick={()=>setView('orbit')}><Icon name="cube" size={17}/>3D</button>
          <button aria-pressed={view==='flat'} onClick={()=>setView('flat')}><Icon name="plan" size={16}/>Floor plan</button>
        </div>
        <span>{sample?'Observation '+sample.seq+(saved?' / '+samples.length:''):'Starting…'}</span>
      </div>
      <div className={'demo-map stage '+(view==='flat'?'flat-stage ':'')+(alarm?'raised ':'')+(power?.voltageV===0?'outage':'')}>
        {view==='flat'?<>
          <Plan dark={dark} selected={room?.id??stations[layer].room} onSelect={id=>selectRoom(id as Room)}
            effect={alarm?.kind==='smoke'||alarm?.kind==='fire'?alarm.kind:undefined} alarm={alarm?.room}
            residents={reading?.residents} previous={prefix.at(-2)?.household?.residents}
            seq={sample?.seq??0} posture={sample?.activity?.posture} circuit={showPower?power:undefined} moving={live||playing}/>
          {contacts?<div className="contact-caption">{perimeterFacts(sample!)}</div>:sensors.map(id=>{
            const {x,z,name}=stations[id];
            return <button key={id} className={'demo-pin pin-'+id}
              style={{left:'calc(50% + '+(x-apartment.width/2)+' * var(--unit))',top:'calc(50% + '+(z-apartment.depth/2)+' * var(--unit))'}}
              onClick={()=>pick(id)} aria-pressed={sensor===id} aria-label={'Choose '+name+' on the plan'}><span>{name}</span></button>;
          })}
        </>:<>
          <div className="plan apartment" key={view+dark} ref={mount} aria-busy="false" data-view={view}>
            {view==='photo'?<img src={dark?night:day} alt="Three-quarter cutaway of the apartment"/>:
              <canvas aria-label="Apartment in 3D. Drag to rotate or select a room to inspect."/>}
            {(view==='photo'||failed)&&reading?.residents.map((r,i)=>
              <i key={i} className={'location p'+i} data-position={r.x+','+r.z}/>)}
            {showRoutes&&<svg aria-hidden="true" className="routes">
              {moves?.map((points,i)=><polyline key={i} data-route={points}/>)}
            </svg>}
            {showPower&&<svg aria-label="Electrical branches" className="power-lines wiring">
              {power?.branches.map(b=><g key={b.room}><polyline data-branch={b.room}/>
                {b.powerW!=null&&b.powerW>0&&<polyline className="flow" data-branch={b.room}/>}</g>)}
            </svg>}
            {(sample?.smokeIndex??0)>=smokeLimit&&<div className={'plume '+(alarm?.kind==='fire'?'flames':'')} data-anchor="smoke">
              {Array.from({length:7},(_,i)=><i key={i} style={{animationDelay:-i*.41+'s'}}/>)}
            </div>}
            {contacts?<>{(['doorway','window'] as const).map(id=><button key={id} data-anchor={id}
              className={'probe contact-probe'+(alarm&&!!atWindow===(id==='window')?' danger':'')}
              aria-pressed={target===id} onClick={()=>focus(id)}>
              <span>{id==='window'?'Window':'Door'}<b>{id==='window'?!contacts.contact?'offline':contacts.window:contacts.lock==='damaged'?'damage':reading?.doorOpen?'open':'closed'}</b></span>
            </button>)}</>:sensors.map(id=><button key={id} data-anchor={id} className={'probe '+id+(alarm&&id===source(alarm)?' danger':'')}
              aria-pressed={id===sensor} aria-label={labels?'Choose '+stations[id].name+' on the plan':'Inspect '+stations[id].title}
              onClick={()=>pick(id)}>
              <span><Icon name={id} size={17}/>{stations[id].name}<b>{read(id,sample)}</b></span>
            </button>)}
          </div>
          <div className="scene-tools">
            {view==='photo'?<button className="explore" onClick={()=>setView('orbit')}><Icon name="cube"/>Explore in 3D</button>:
              !failed&&<>
                <button aria-label="Rotate left" title="Rotate left" onClick={()=>model.current?.rotate(-Math.PI/5)}><Icon name="left"/></button>
                <button aria-label="Rotate right" title="Rotate right" onClick={()=>model.current?.rotate(Math.PI/5)}><Icon name="right"/></button>
                <button aria-label="Reset view" title="Whole home" onClick={()=>focus('home')}><Icon name="fit"/></button>
              </>}
            <button aria-label="Movement trails" title="Movement trails" aria-pressed={trail} onClick={()=>toggleTrail(!trail)}><Icon name="trail"/></button>
          </div>
          {failed&&<div className="no-orbit">Fixed camera · WebGL unavailable</div>}
          {choosing&&<div className="object-choices">
            <strong>{sensor==='smoke'?'Next smoke reading':sensor==='panel'?'Panel signal':'Shelf item'}</strong>
            {actions[sensor].map(([label,value])=><button key={label} disabled={disabled} onClick={()=>exam.submit(value)}>{label}</button>)}
          </div>}
          {alarm&&!working&&<button className="scene-alarm" onClick={()=>focus(source(alarm))}>{visibleAlert} · #{alarm.detectedSeq}</button>}
        </>}
        {working&&!contacts&&<div className="object-choices lab-actions" aria-label="Virtual sensor actions">
          {operations.map(([op,label])=><button key={op} disabled={disabled} onClick={()=>lab.step(op)}>{label}</button>)}
          <button disabled={disabled} onClick={()=>lab.step('wait')}>+1 s</button>
        </div>}
      </div>
      <div className="room-strip">
        <select aria-label="Focus room" value={room?.id??'home'} onChange={e=>e.target.value==='home'?focus('home'):selectRoom(e.target.value as Room)}>
          <option value="home">{target==='home'||room?'Whole home':selected}</option>
          {rooms.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}
        </select>
        <span>{room?roomReadout==null?'Occupancy unknown':roomReadout+' in room':
          contacts?'Select door or window to inspect':working&&view==='orbit'&&!failed?(sensor==='shelf'?'Tap the door or parcel':sensor==='smoke'?'Tap the stove to raise smoke':'Select a panel signal'):
          view==='flat'?'Select a sensor':failed?'Select a reading':'Select a sensor or room · Drag to orbit'}</span>
        <strong><Icon name="people" size={18}/>{reading?.occupants??'—'} inside</strong>
      </div>
      <div className="replay-bar">
        {saved&&<button aria-label="Previous observation" disabled={index<=0} onClick={()=>go(index-1)}>‹</button>}
        <button aria-label={playing?'Pause playback':'Play observations'} disabled={samples.length<2}
          onClick={()=>{if(playing)play(false);else{if(!replay||index===samples.length-1)go(0);play(true);}}}>
          <Icon name={playing?'pause':'play'} size={16}/></button>
        {saved&&<button aria-label="Next observation" disabled={index>=samples.length-1} onClick={()=>go(index+1)}>›</button>}
        <span>{sample?(sample.simMs/1000)+' s':'—'}</span>
        <input aria-label="Review observation" type="range" min={0} max={Math.max(samples.length-1,1)} disabled={samples.length<2}
          value={replay?index:Math.max(0,samples.length-1)} onChange={e=>go(+e.target.value)}/>
        {saved?<select aria-label="Playback speed" value={rate} onChange={e=>setRate(+e.target.value)}>
          {[.5,1,2].map(n=><option key={n} value={n}>{n}×</option>)}
        </select>:<button className="return-now" disabled={!replay} onClick={()=>go(-1)}>{replay?'Exit replay':live?'Live':'Latest'}</button>}
      </div>
      {saved&&<div className="recording-meta">
        <span>{new Date(samples[0].receivedAt).toLocaleString()} · Read only</span>
        <button onClick={()=>go(-1)}>{online?'Return to live':'Exit recording'}</button>
      </div>}
      {!replay&&incident&&<div className="event-jumps">
        {incidents.slice(0,-1).map(i=><button key={i.id} onClick={()=>go(samples.findIndex(s=>s.seq===i.detectedSeq))}>
          {hazardNames[i.kind??'smoke']} · #{i.detectedSeq}</button>)}
        {([['First sign',incident.onsetSeq],['Alert',incident.detectedSeq],['Recovery',incident.recoveredSeq]] as const).map(([label,seq])=>
          seq!=null&&<button key={label} onClick={()=>go(samples.findIndex(s=>s.seq===seq))}>{label} · #{seq}</button>)}
      </div>}
    </section>
    {viewOnly?<section className="demo-desk observation">
      <div className="demo-body">
        <span className="eyebrow">{replay?'Replay':'Simulation'} · {sample?'Observation '+sample.seq:'Waiting'}</span>
        <h2>{finding?.title??room?.name??stations[inspected].title}</h2>
        {finding&&sample&&<><p>{finding.detail}</p><strong>{perimeterFacts(sample)}</strong></>}
        {replay&&sample&&!contacts&&<div className="replay-cue">{sample.household?.entering?'Resident crossed the doorway':
          index>0&&sample.itemPresent!==samples[index-1].itemPresent?flag(sample.itemPresent,'Parcel returned','Parcel removed'):
          index>0&&sample.household?.doorOpen!==samples[index-1].household?.doorOpen?flag(sample.household?.doorOpen,'Door opened','Door closed'):
          alarm?.detectedSeq===sample.seq?'Warning issued':incident?.recoveredSeq===sample.seq?'Readings returned to normal':
          'Recorded readings'} · {sample.simMs/1000} s</div>}
        {room&&<p>{roomReadout==null?'Room occupancy unavailable':roomReadout+' in room · '+(reading?.occupants??'—')+' at home'}</p>}
        {!contacts&&<Signal sensor={inspected} samples={prefix}/>}
        {inspected==='panel'&&power&&branchLoads.map(b=><div className="branch-row" key={b.room}>{b.name}<b>{watts(power.branches.find(r=>r.room===b.room)?.powerW??null)}</b></div>)}
        {inspected==='shelf'&&sample?.activity&&<p>{sample.activity.posture} · {flag(sample.activity.moving,'Moving','Still')}</p>}
        <div className={'demo-outcome '+(alarm?'amber':'')}>
          <b>{alarm?visibleAlert:incident?'Readings recovered':'No alert at this point'}</b>
          {incident&&<><p>{incident.evidence}</p>
            {saved&&<small className="record-id">Incident {incident.id}</small>}
            {visibleContacts(incident,sample!.seq).map(c=><p key={c.id}>{c.text}</p>)}</>}
        </div>
        {saved?<div className="recording-log">
          <h3>Recorded events</h3>
          {events.sort((a,b)=>b.index-a.index).map(e=><button key={e.id} onClick={()=>go(e.index)} aria-current={e.index===index?'step':undefined}>
            <time>{e.time} s</time><span>{e.label}</span>
          </button>)}
          {entry&&<details><summary>Entry assessment · #{entry.seq}</summary><p>{entry.explanation}</p>
            {entryComparison(entry).map(line=><p key={line}>{line}</p>)}</details>}
          <small className="record-id">Run {runId}</small>
        </div>:replay?<><button className="primary demo-primary" onClick={()=>go(-1)}>Return to latest · #{last?.seq}</button>
          <small>Playback is local. It sends no commands or alerts.</small>
          {lab&&status==='ended'&&sample&&sample.seq<20&&!incident&&<>
            <button className="demo-primary" disabled={disabled} onClick={()=>lab.branch(sample.seq)}>Start new run from #{sample.seq}</button>
            <small>Keep the readings up to this point and try a different action. The original run stays in history.</small>
          </>}
        </>:<p>Select a sensor to see its readings. Use the timeline to review an event.</p>}
      </div>
    </section>:children}
  </div>;
}
