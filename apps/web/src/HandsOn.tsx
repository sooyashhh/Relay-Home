import { useEffect, useRef, useState } from 'react';
import {
  decisionAt, hazardNames, latestEntry, entryComparison, type LabAction, type Delivery, type DemoControl, type DemoSensor,
  type ResidentClient, type Snapshot,
} from '@relay/core';
import { Signal, Studio } from './Studio';
import {EntryDrills} from './EntryDrills';
import { Icon } from './HomeTour';
import './hands-on.css';

const scenarios = {
  smoke: {
    label: 'Smoke', room: 'Kitchen', title: 'Will the home raise an alert?',
    intro: 'Watch the smoke index climb. You choose the next reading and see whether the home raises a warning.',
    prompt: 'Set the next smoke index',
    explain: 'Two readings of 45 or higher trigger a warning.',
  },
  shelf: {
    label: 'Entry', room: 'Living & dining', title: 'What happened at the door?',
    intro: 'A resident walks in. An item disappears from the shelf. You decide whether it is still missing at the next check.',
    prompt: 'Is the item back on the shelf?',
    explain: 'After an entry, three absent readings trigger a warning.',
  },
  panel: {
    label: 'Power', room: 'Electrical panel', title: 'Why did the power go out?',
    intro: 'The supply will drop to zero volts. Set the virtual fault signal and watch what happens to the power paths.',
    prompt: 'Choose the panel signal',
    explain: 'Zero volts alone cannot identify a short circuit.',
  },
};
type Props = {
  lab: boolean;
  expanded: boolean;
  snap: Snapshot;
  control: DemoControl | null;
  dark: boolean;
  clients: ResidentClient[];
  online: boolean;
  busy: boolean;
  act: (action: string, fields?: object) => Promise<void>;
  message: string;
  fetchTraces: () => Promise<Delivery[]>;
};

function Receipts({ incident, online, fetchTraces }: Pick<Props,'online'|'fetchTraces'> & { incident: string }) {
  const [rows, setRows] = useState<Delivery[] | null>([]);
  const latest = useRef(fetchTraces);
  latest.current = fetchTraces;
  useEffect(() => {
    if (!online) return;
    let stopped = false;
    let timer: number | undefined;
    async function refresh() {
      try {
        const data = (await latest.current()).filter(r => r.incidentId === incident);
        if (!stopped) setRows(data);
        if (data.length && data.every(r => r.roundTripMs !== null)) return;
      } catch {
        if (!stopped) setRows(null);
      }
      if (!stopped) timer = window.setTimeout(refresh, 1200);
    }
    void refresh();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [incident, online]);
  return <div className="demo-receipts">
    <small>Render acknowledgements · round trip</small>
    {!online || !rows ? <p>Receipts unavailable</p> : !rows.length ?
      <p>No delivery recorded yet</p> : rows.map(r =>
      <div key={r.id}>{r.display}<b>{r.roundTripMs === null ? 'Waiting' : r.roundTripMs.toFixed(1) + ' ms'}</b></div>)}
  </div>;
}

export function HandsOn({lab, expanded, snap, control, clients, dark, online, busy, act, message, fetchTraces}: Props) {
  const [choice, choose] = useState<DemoSensor>(control?.sensor ?? (lab?'shelf':'smoke'));
  const [hour,setHour]=useState(2);
  const [security,showSecurity]=useState(location.hash==='#entry-drills');
  const [index, setIndex] = useState(44);
  const active = snap.status === 'running' || snap.status === 'paused';
  const sensor = active && control ? control.sensor : choice;
  const topic = scenarios[sensor];
  const at = decisionAt[sensor];
  const matching = control?.sensor === sensor;
  const length = snap.samples.length;
  const last = snap.samples.at(-1);
  const waiting = matching && snap.status === 'paused' && length === at - 1 && control.reading === undefined;
  const answered = matching && length >= at;
  const alert = snap.incidents.at(-1);
  const ongoing = alert?.recoveredSeq === null;
  const held = ongoing && snap.status === 'paused' && answered;
  const canStart = !active && !answered;
  const current = answered ? snap.samples[at-1] : last;
  const remaining = at - 1 - length;
  const disabled = busy || !online;
  const submit = (reading: number | boolean | null) => act('submit',{sensor, reading});
  const start = () => act('prepare',{sensor});
  useEffect(() => { if (control?.sensor) choose(control.sensor); }, [control?.sensor, snap.runId]);
  const reading = sensor === 'smoke' ? current?.smokeIndex ?? 'Missing' :
    sensor === 'shelf' ? current?.itemPresent ? 'Present' : 'Absent' :
    current?.circuit?.fault ? 'Fault' : 'No fault';
  const result = sensor === 'smoke' ?
    current?.smokeIndex == null ? 'The reading is missing. The rule needs two known readings.' :
    'The second reading was below 45. The sequence stopped.' :
    sensor === 'shelf' ? 'The item returned before the third absence. Entry alone did not trigger a warning.' :
    'The supply dropped to 0 V with no fault signal. The power paths stopped.';
  const decision = answered && !alert ? result : alert?.evidence;
  const step=(operation:LabAction)=>act('step',{seq:last?.seq,operation});
  const entry=latestEntry(snap.samples,length-1);
  const absence=snap.samples.slice(-3).reverse().findIndex(s=>s.itemPresent!==false);
  const absent=absence<0?Math.min(3,length):absence;
  const suggest=sensor==='shelf'?(!entry?!last?.household?.doorOpen?'Open the front door, then walk in.':'Walk in to compare the clock rule with the learned routine.':
    ongoing&&alert.kind==='entry'?'Return the item and close the door to test recovery.':
    last?.itemPresent?'Remove the parcel, then advance two seconds to check persistence.':
      'Item absent for '+absent+' of 3 checks. Return it or let another second pass.'):
    sensor==='panel'?'Compare an outage with a panel fault. Try holding an overload for three readings.':
      'Raise the smoke index and wait a second, or clear the air before the next reading.';
  if((security&&!active)||last?.perimeter&&active)return <EntryDrills
    snap={snap} busy={busy} dark={dark} expanded={expanded} online={online} message={message} act={act}
    other={()=>{if(last?.perimeter&&!active)void act('reset');location.hash='hands-on';showSecurity(false);}}
    receipts={alert&&<Receipts key={alert.id} incident={alert.id} online={online} fetchTraces={fetchTraces}/>}/>;
  return <main className="hands">
    <div className="demo-heading">
      <div><span className="eyebrow">Examiner · Simulation</span><h1>{lab?'Free play':'Incident studio'}</h1></div>
      <div className="studio-entry">
        {!active&&<button className="entry-link" disabled={disabled} onClick={()=>{location.hash='entry-drills';showSecurity(true);}}>Entry scenarios</button>}
        {!active&&<div className="launch-lab">
          <select aria-label="Entry hour" value={hour} onChange={e=>setHour(+e.target.value)}>
            <option value={2}>02:00</option><option value={18}>18:00</option>
          </select>
          <button disabled={disabled} onClick={()=>{choose('shelf');void act('lab',{hour});}}><Icon name="cube"/>{lab?'New run':'Free play'}</button>
        </div>}
        {!expanded&&<a href="#trials">All trials <span aria-hidden="true">↗</span></a>}
      </div>
    </div>
    <Studio snap={snap} expanded={expanded} online={online} dark={dark}
      lab={lab?{step,branch:seq=>act('branch',{seq})}:undefined}
      exam={{sensor, choose, locked:(active&&!lab)||busy, busy, waiting:!!waiting, submit}}>
      <section className="demo-desk">
        <div className="demo-switch" aria-label="Choose a drill">
          {(Object.keys(scenarios) as DemoSensor[]).map(id =>
            <button key={id} aria-pressed={sensor===id} disabled={active&&!lab || busy}
              onClick={() => choose(id)}><Icon name={id} size={16}/>{scenarios[id].label}</button>)}
        </div>
        <div className="demo-body">
          {!online && <p role="alert">Disconnected. Controls will return when the laptop reconnects.</p>}
          {lab ? <>
            <div className="eyebrow">Manual simulation · {String(last?.household?.hour??0).padStart(2,'0')}:00 · {length} / 20</div>
            <h2 aria-live="polite">{ongoing?hazardNames[alert.kind??'smoke']:!active?'Run complete':sensor==='shelf'?'Door & parcel':sensor==='panel'?'Electrical supply':'Air & temperature'}</h2>
            <Signal sensor={sensor} samples={snap.samples}/>
            {active&&<>
              <p>{ongoing&&alert.kind!=='entry'?'Test recovery by '+(alert.room==='kitchen'&&alert.kind!=='overload'?'clearing the air.':'restoring the supply.'):suggest}</p>
              <button className="primary demo-primary" disabled={disabled} onClick={()=>step('wait')}>Advance 1 second <Icon name="arrow"/></button>
              <small>{ongoing?'Resolve this alert before testing the next hazard.':'Each action records one observation.'}</small>
            </>}
            {!!alert&&<div className={'demo-outcome'+(ongoing?' amber':'')}>
              <b>{ongoing?'Drill · Alert at #'+alert.detectedSeq:'Recovered at #'+alert.recoveredSeq}</b>
              <p>{alert.evidence}</p><small>ID {alert.id.slice(0,8)}</small>
            </div>}
            {entry&&sensor==='shelf'&&<div className="learned">
              <strong>Entry at #{entry.seq}</strong>
              <p>{entry.explanation}</p>
              {entryComparison(entry).slice(0,2).map(line=><div key={line}>{line}</div>)}
            </div>}
            {alert&&<Receipts key={alert.id} incident={alert.id} online={online} fetchTraces={fetchTraces}/>}
            {active?<button disabled={disabled} className="demo-quiet" onClick={()=>act('end')}>Finish free play</button>:<>
              <p>Use the timeline to try another action before the first warning.</p>
              <button disabled={disabled} className="demo-quiet" onClick={()=>act('reset')}>Return to routine</button>
            </>}
          </> : active && !control ? <>
            <h2>A preset trial is active</h2><p>Finish it in All trials to take control of a sensor.</p>
          </> : <>
            <div className="eyebrow">{topic.room} · {canStart ? 'Your challenge' :
              answered ? 'Observation ' + at : waiting ? 'Your turn' : 'Preparing'}</div>
            <h2 aria-live="polite">{canStart ? topic.title : answered ?
              alert?.kind ? hazardNames[alert.kind] : 'No alert triggered' :
              waiting ? topic.prompt : 'Watch the home'}</h2>
            <Signal sensor={sensor} samples={snap.samples}/>
            {canStart ? <>
              <p>{topic.intro}</p>
              <button disabled={disabled} className="primary demo-primary" onClick={start}>Start demo</button>
              <small>At observation {at-1}, the home waits for your choice.</small>
            </> : answered ? <>
              <div className={'demo-outcome' + (ongoing ? ' amber' : '')}>
                <b>{sensor==='smoke' ? 'Your smoke reading' : sensor==='panel' ? 'Panel' : 'Shelf'} · {reading}</b>
                <p>{decision}</p>
                {alert && <small>{ongoing ? 'Warning recorded' : 'Recovered at #' + alert.recoveredSeq} · Drill · ID {alert.id.slice(0,8)}</small>}
              </div>
              {alert && <Receipts key={alert.id} incident={alert.id} online={online} fetchTraces={fetchTraces}/>}
              {!active && <button disabled={disabled} className="primary demo-primary" onClick={start}>Try another choice</button>}
            </> : <>
              <div className="demo-progress" aria-hidden="true">{Array.from({length:at-1},(_,i) =>
                <i key={i} className={i < length ? 'seen' : ''}/>)}</div>
              <p>{sensor === 'smoke' ? waiting ? 'The first high reading was ' + last?.smokeIndex + '. Choose the next value.' :
                'Watch the kitchen smoke index rise.' : sensor === 'shelf' ? waiting ?
                  'The shelf has been empty for two readings since the entry.' : 'Follow the resident through the front door.' :
                  waiting ? 'The supply will fall to 0 V on the next reading.' : 'Watch the three powered branches.'}</p>
              {waiting && sensor==='smoke' && <>
                <div className="demo-value">
                  <button disabled={disabled || index===0} aria-label="Decrease smoke index" onClick={()=>setIndex(index-1)}>−</button>
                  <strong>{index}</strong>
                  <button disabled={disabled || index===100} aria-label="Increase smoke index" onClick={()=>setIndex(index+1)}>+</button>
                </div>
                <input type="range" aria-label="Next smoke index" min={0} max={100} value={index} disabled={disabled}
                  onChange={e=>setIndex(Number(e.target.value))}/>
                <small>{topic.explain}</small>
                <button disabled={disabled} className="primary demo-primary" onClick={()=>submit(index)}>Send reading · {index}</button>
                <button className="demo-quiet" disabled={disabled} onClick={()=>submit(null)}>Send a missing reading</button>
              </>}
              {waiting && sensor !== 'smoke' && <>
                <button disabled={disabled} className="primary demo-primary" onClick={()=>submit(true)}>
                  {sensor==='shelf'?'Return the item':'Fault signal on'}</button>
                <button disabled={disabled} className="demo-primary" onClick={()=>submit(false)}>
                  {sensor==='shelf'?'Leave the shelf empty':'Fault signal off'}</button>
                <small>{topic.explain}</small>
              </>}
              {!waiting && <strong>{remaining} more {remaining===1?'reading':'readings'} until your turn</strong>}
            </>}
            {active && <div className="demo-actions">
              {!waiting && <button disabled={disabled} onClick={()=>act(snap.status==='paused'?'resume':'pause')}>
                {held?'Watch recovery':snap.status==='paused'?'Resume':'Pause'}</button>}
              <button disabled={disabled} onClick={()=>act('end')}>End drill</button>
            </div>}
            {!active && control && <button className="demo-quiet" disabled={disabled} onClick={()=>act('reset')}>Return to routine</button>}
          </>}
          {message && <p role="alert">{message}</p>}
        </div>
        <div className="demo-devices">
          <strong>Resident screens</strong>
          {!online ? <p>Connection unavailable</p> : clients.length ? clients.map((c,i)=>
            <div key={i}><span>{c.display}</span><small>Sound {c.sound?'on':'off'}</small></div>) :
            <p>Pair a resident screen to see the alert there too.</p>}
        </div>
      </section>
    </Studio>
    <p className="mono demo-id">Run {snap.runId}</p>
  </main>;
}

