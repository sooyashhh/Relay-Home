import React,{useState} from 'react';
import {Plan} from '../src/Plan';
import {rooms} from '@relay/core';

export default function Practice(){
  const [room,select]=useState('living'),[night,toggle]=useState(false),[answer,check]=useState('');
  const living=room==='living';
  return <section className="panel practice">
    <div className="spread"><span className="badge">Simulation only</span>
      <button className="link" onClick={()=>toggle(!night)}>{night?'Day view':'Night view'}</button></div>
    <h2>Find the entrance</h2>
    <p>Someone walks through the front door. Pick the first room they enter, then check the route.</p>
    <Plan dark={night} selected={room} onSelect={id=>{select(id);check('');}} seq={0} moving={false}/>
    <button className="main-action" onClick={()=>check(living?'Correct. The entrance opens into the living area. Place the line across the doorway.':'Look for the exterior door near the living area. Try again.')}>Check {rooms.find(r=>r.id===room)?.name}</button>
    {answer&&<p role="status">{answer}</p>}
    <small>Practice apartment. Nothing here changes the live watch or sends an alert.</small>
  </section>;
}
