import React,{useMemo,useState} from 'react';
import {limits,closedBreaker,measureCircuit,referenceCircuit,stepBreaker,type Circuit} from '../../../packages/core/src/electrical-lab';
import {defaultGate,gateTracker} from '../../../packages/core/src/gate';

export function Lab(){
  const [c,set]=useState(referenceCircuit),[breaker,update]=useState(closedBreaker);
  const [log,record]=useState<string[]>([]),[replay,show]=useState(false);
  const m=useMemo(()=>measureCircuit(c),[c]);
  const activeWatts=Math.abs(m.watts)<1e-8?0:m.watts;
  function add(value:string){record(rows=>[value,...rows].slice(0,6));}
  function apply(next:Circuit,duration:number){
    const result=stepBreaker(breaker,measureCircuit(next),duration);
    set(next);update(result);
    const elapsed=result.cause==='Overcurrent'?result.current:result.elapsed;
    const previous=result.cause==='Overcurrent'?breaker.current:result.cause===breaker.pending?breaker.elapsed:0;
    const caption=breaker.cause?'Latched':result.cause
      ?'Trip after '+elapsed+' ms of fault · '+(elapsed-previous)+' ms into this step'
      :duration+' ms';
    add(caption+' · '+next.voltage+' V / '+next.amps+' A · '+(result.cause??'Closed'));
  }
  function trial(){
    const track=gateTracker(defaultGate);
    const entries=[.24,.34,.42,.54,.62,.67].flatMap((x,i)=>track([{x,y:.6,confidence:.92}],250*i));
    show(entries.length===1);apply({...referenceCircuit,amps:14},500);
  }
  const x=16+(m.va?Math.max(0,m.watts/m.va)*120:0),y=136-(m.va?m.vars/m.va*120:0);
  const safe=stepBreaker(breaker,m,0,true).cause===undefined;
  const path=(kind:'v'|'a')=>m.waves.map(({v,a},i)=>i+','+(85-(kind==='v'?v/6:a*2.75))).join(' ');
  return <div className="lab">
    <div className="section-title"><span className="badge">Simulation only</span><h1>Electrical protection</h1>
      <p>Single-phase test circuit. No mains control or alerts.</p>
      {replay&&<div className="drill-result"><b>Simulated · {breaker.cause} trip</b><span>Replay · One inward crossing · No dispatch</span></div>}</div>
    <div className="columns"><section className="panel scope">
      <h2>Voltage & current</h2>
      <svg className="wave" viewBox="0 0 512 170" role="img" aria-label={`Simulated voltage and current, four cycles in ${(4000/c.frequency).toFixed(1)} ms. Current lags by ${c.phase} degrees.`}>
        <path d="M0 85H512M128 0V170M256 0V170M384 0V170" stroke="#49474f" fill="none"/>
        <polyline points={path('v')} fill="none" stroke="#bcadff" strokeWidth="3"/>
        <polyline points={path('a')} fill="none" stroke="#74dcbd" strokeWidth="3"/>
      </svg>
      <div className="spread sweep"><small>0 ms</small><small>4 cycles · {(4000/c.frequency).toFixed(1)} ms</small></div>
      <div className="spread wave-key"><b className="lav">{m.vrms.toFixed(1)} V RMS</b><b className="mint">{m.irms.toFixed(1)} A RMS</b></div>
      <div className="values">{[[activeWatts.toFixed(1),'W'],[m.va.toFixed(1),'VA'],[m.pf?.toFixed(2)??'—','PF']].map(([v,u])=><div key={u}><b>{v}</b><small>{u}</small></div>)}</div>
      <div className="power-triangle">
        <svg viewBox="0 0 152 152" role="img" aria-label="Power triangle with real, reactive and apparent power">
          <path d="M16 8V136H144" fill="none" stroke="#61637a"/>
          {m.va>0&&<g fill="none" strokeWidth="4" strokeLinejoin="round">
            <path d={`M16 136 H${x}`} stroke="#86e2c2"/>
            <path d={`M${x} 136 V${y}`} stroke="#E9AC64"/>
            <path d={`M16 136 L${x} ${y}`} stroke="#AB9FF2" strokeDasharray="6 3"/>
          </g>}
        </svg>
        <div><h2>Power triangle</h2>
          <small className="mint">P · {activeWatts.toFixed(1)} W</small>
          <small className="amber">Q · {m.vars.toFixed(1)} var</small>
          <small className="lav">S · {m.va.toFixed(1)} VA</small>
          <small>{m.va?c.phase+'° lag · PF = cos φ':'PF undefined at zero VA'}</small>
        </div>
      </div>
      {([['voltage','Voltage',0,300,'V'],['amps','Load',0,20,'A'],['frequency','Frequency',40,65,'Hz'],['phase','Phase lag',0,90,'°']] as const)
        .map(([key,label,min,max,u])=><label key={key}><span className="spread">{label}<b>{c[key]} {u}</b></span>
          <input type="range" min={min} max={max} aria-label={label} value={c[key]} onChange={e=>set({...c,[key]:Number(e.target.value)})}/></label>)}
      <small>{m.rate} samples/s · 128 per cycle · Separate vertical scales</small>
    </section>
    <section className="panel breaker"><h2>Virtual breaker</h2>
      <h3 role="status" className={breaker.cause?'amber':'mint'}>{breaker.cause?'Tripped · '+breaker.cause:'Closed'}</h3>
      <p>Trip below 190 V or above 255 V for 500 ms, or above 10 A for 300 ms. Readings show the applied test input.</p>
      <div className="trip-meters">{([['Voltage',breaker.elapsed,limits.voltageDelay],['Current',breaker.current,limits.currentDelay]] as const).map(([label,n,total])=>
        <div key={label}><div className="spread"><small>{label}</small><small>{n} / {total} ms</small></div>
          <progress aria-label={label+' fault duration'} value={n} max={total}/></div>)}</div>
      <div className="faults">{([['Sag',175,5],['Swell',270,5],['Overload',230,14]] as const).map(([name,voltage,amps])=>
        <button key={name} disabled={!!breaker.cause} aria-pressed={c.voltage===voltage&&c.amps===amps}
          onClick={()=>set({...c,voltage,amps})}>{name}</button>)}</div>
      <small>Input · {c.voltage} V / {c.amps} A. Step to apply. Timers freeze at trip.</small>
      <div className="twins"><button disabled={!!breaker.cause} onClick={()=>apply(c,100)}>Step 100 ms</button>
        <button disabled={!!breaker.cause} onClick={()=>apply(c,500)}>Step 500 ms</button></div>
      <button className="main-action" disabled={!!breaker.cause} onClick={trial}>Run entry & overload drill</button>
      <button onClick={()=>apply(referenceCircuit,100)}>Restore normal load</button>
      <button disabled={!breaker.cause||!safe} onClick={()=>{update(closedBreaker);show(false);add('Manual reset · Closed');}}>Reset breaker</button>
      <p>Restore safe inputs before resetting. The breaker stays open until you reset it.</p>
      <h2>Simulation log</h2>{log.length?log.map((s,i)=><p key={i}>{s}</p>):<p>Choose a step to advance simulated time.</p>}
    </section></div>
  </div>;
}
