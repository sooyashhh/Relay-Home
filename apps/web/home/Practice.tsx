import React,{useState} from 'react';
import {Plan} from '../src/Plan';
import {assessPerimeter,perimeterFacts,rooms,type PerimeterAction,type Sample} from '@relay/core';
import {movePerimeter,startPerimeter} from '../../../packages/core/src/perimeter-simulation';

const trials=[
  {label:'Visitor',steps:[['approach','Approach door'],['ring','Ring bell'],['verify','Approve one visitor'],['release','Unlock door'],['crossDoor','Enter home'],['follow','Second person follows']]},
  {label:'Door',steps:[['approach','Approach door'],['strike','Knock once'],['strike','Repeat impact'],['damage','Damage latch'],['forceOpen','Force door open'],['crossDoor','Cross threshold']]},
  {label:'Window',steps:[['atWindow','Approach window'],['shatter','Break glass'],['crossWindow','Cross window']]},
  {label:'Sensor',steps:[['dropContact','Disconnect contact'],['restoreContact','Restore contact']]}
] as const;
function initial(){
  const s:Sample={seq:1,simMs:0,receivedAt:'simulation',room:'kitchen',temperatureC:null,smokeIndex:null,
    household:{hour:20,occupants:1,doorOpen:false,entering:false,residents:[]}};
  startPerimeter(s);
  return [s];
}
function advance(history:Sample[],action:PerimeterAction){
  const s=history.at(-1)!;
  const next={...s,seq:s.seq+1,simMs:s.simMs+1000};
  if(!movePerimeter(next,action))throw Error('Invalid perimeter step');
  return [...history,next];
}
export default function Practice(){
  const [room,select]=useState('living'),[night,toggle]=useState(false),[answer,check]=useState('');
  const [trial,pick]=useState<number>(),[history,record]=useState(initial);
  const living=room==='living',active=trial!==undefined;
  const current=history.at(-1)!,step=active?trials[trial].steps[history.length-1]:undefined;
  const decision=assessPerimeter(history)!;
  const alert=decision.status==='alert';
  const reset=(index?:number)=>{pick(index);record(initial());select('living');check('');};
  return <section className={'panel practice'+(active?' exercise':'')}>
    <div className="spread"><span className="badge">Simulation only</span>
      <button className="link" onClick={()=>toggle(!night)}>{night?'Day view':'Night view'}</button></div>
    <div className="switcher" role="group" aria-label="Perimeter exercise">
      {trials.map(({label},i)=><button key={label} aria-pressed={trial===i} onClick={()=>reset(i)}>{label}</button>)}
    </div>
    {!active&&<><h2>Find the entrance</h2>
      <p>Pick the first room inside the front door, or choose a situation above to test the sensors.</p></>}
    <div className="exercise-layout">
      <div className="stack">
        <Plan dark={night} selected={room} onSelect={id=>{select(id);check('');}} seq={current.seq}
          residents={active?current.household?.residents:undefined} previous={history.at(-2)?.household?.residents}
          moving={false} alarm={active&&alert?'living':undefined}/>
      </div>
      {!active?<div className="stack">
        <button className="main-action" onClick={()=>check(living?'Correct. The entrance opens into the living area. Place the line across the doorway.':'Look for the exterior door near the living area. Try again.')}>Check {rooms.find(r=>r.id===room)?.name}</button>
        {answer&&<p role="status">{answer}</p>}
      </div>:<div className="stack exercise-detail">
        <div role="status" className="stack">
          <div className="spread"><b className={alert?'urgent':decision.status==='review'?'amber':'mint'}>
            {alert?'Simulated alert':decision.status==='review'?'Review':'Normal'}</b><small>{current.simMs/1000} s</small></div>
          <h2>{decision.title}</h2><p>{decision.detail}</p>
          <small>{perimeterFacts(current)}</small>
          {alert&&<small>Review the living area and verify the signal. No message sent.</small>}
        </div>
        {step?<button className="main-action" onClick={()=>record(advance(history,step[0]))}>{step[1]}</button>:
          <button className="main-action" onClick={()=>reset(trial)}>Repeat exercise</button>}
        <div className="twins">
          <button disabled={history.length===1} onClick={()=>record(history.slice(0,-1))}>Back one step</button>
          <button className="link" onClick={()=>reset()}>Room quiz</button>
        </div>
        <ol aria-label="Decision history">{history.map((s,i)=>
          <li key={s.seq}>{s.simMs/1000} s · {assessPerimeter(history.slice(0,i+1))!.title}</li>)}</ol>
      </div>}
    </div>
    <small>Virtual contacts and occupants. No camera inference, live watch changes or dispatch.</small>
  </section>;
}
