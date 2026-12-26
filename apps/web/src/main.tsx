import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io, type Socket } from 'socket.io-client';
import {
  rooms,
  drillTitle,
  activityLabel,
  entryComparison,
  timeline,
  calculation,
  branchLoads,
  circuitSummary,
  watts,
  visibleContacts,
  hourLabel,
  latestEntry,
  type Role,
  type Snapshot,
  type ResidentClient,
  type ExaminerControl,
  decisionAt,
  type WatchState,
  watchLabels,
  assessPerimeter,perimeterFacts,
} from '@relay/core';
import { Plan } from './Plan';
import { Benchmark, type BenchmarkData } from './Benchmark';
import { Trace } from './Trace';
import { cachedHistory, cachedRun, saveSnapshot } from './cache';
import './style.css';
import { HandsOn } from './HandsOn';
import { Watch, tone } from './Watch';
import { HomeTour, Icon } from './HomeTour';
import { Studio } from './Studio';
import './home.css';
import './studio.css';
import './recordings.css';
import {SecurityHome,desktop} from './SecurityHome';
import {BrowserAccess} from './BrowserAccess';

const role: Role = location.pathname === '/examiner' ? 'examiner' : 'viewer';
const key = 'relay-session-' + role;
const recentKey = 'relay-last-viewed';
if (
  role === 'viewer' &&
  'serviceWorker' in navigator &&
  window.isSecureContext
) {
  void navigator.serviceWorker
    .register('/resident-sw.js')
    .catch(() => console.warn('Offline reload is unavailable'));
}
async function api(path: string, token: string, body?: unknown) {
  const r = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await r.json();
  if (!r.ok) throw new Error(result.error);
  return result;
}
function Pair({ done }: { done: (token: string) => void }) {
  const [code, setCode] = useState(''),
    [error, setError] = useState('');
  return (
    <form
      className="pair"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const result = await api('pair', '', { role, code });
          done(result.token);
        } catch (err) {
          setError(String(err));
        }
      }}
    >
      <span className="eyebrow">Device pairing</span>
      <h1>
        {role === 'viewer' ? 'Connect to your home' : 'Pair examiner console'}
      </h1>
      <p>Enter the six-digit {role} code from the laptop terminal.</p>
      <label>
        Pairing code
        <input
          autoFocus
          inputMode="numeric"
          pattern="[0-9]{6}"
          required
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </label>
      <button className="primary">Pair device</button>
      <p role="alert">{error}</p>
    </form>
  );
}
function Examiner({
  expanded,
  snap,
  token,
  online,
  clients,
  control,
  dark,
}: {
  snap: Snapshot;
  token: string;
  online: boolean;
  clients: ResidentClient[];
  control: ExaminerControl | null;
  dark: boolean;
  expanded: boolean;
}) {
  const [handsOn, setHandsOn] = useState(['#hands-on','#entry-drills'].includes(location.hash));
  useEffect(() => {
    const update = () => setHandsOn(['#hands-on','#entry-drills'].includes(location.hash));
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [trial, setTrial] = useState('kitchen-smoke'),
    [seed, setSeed] = useState('24'),
    [msg, setMsg] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => setMsg(''), [snap.runId]);
  const [point, setPoint] = useState<number | null>(null);
  useEffect(() => setPoint(null), [snap.runId]);
  const recorded =
    point == null ? null : snap.samples.find((s) => s.seq === point);
  async function act(action: string, fields: object = {}) {
    setBusy(true);
    setMsg('');
    try {
      if (action === 'reveal') {
        const r = await api('runs/' + snap.runId + '/reveal', token);
        setMsg(
          `${r.trial} · seed ${r.seed} · ${r.entry ? (r.entry.review ? 'Review entry time' : 'Familiar entry time') + ' · ' + r.entry.explanation + ' · ' + entryComparison(r.entry).slice(0, 2).join(' · ') + ' · Clock outcome · ' + r.ruleOutcome + ' · Model outcome · ' + r.modelOutcome + ' · ' : ''}Rule ${r.ruleDetected ? 'alerted' : 'did not alert'} · Hazard rules only`,
        );
      } else
        await api('command', token, {
          action,
          runId: snap.runId,
          ...fields,
          ...(action === 'start' ? { trial, seed: Number(seed) } : {}),
        });
    } catch (err) {
      setMsg(String(err));
    } finally {
      setBusy(false);
    }
  }
  const s = snap.status;
  const matched = control?.runId === snap.runId ? control : null;
  const demo = matched&&'sensor' in matched?matched:null;
  const lab = !!matched&&'lab' in matched;
  const waiting = demo && demo.reading === undefined &&
    snap.samples.length === decisionAt[demo.sensor] - 1 && s === 'paused';
  if (handsOn || expanded)
    return <HandsOn lab={lab} expanded={expanded} snap={snap} control={demo} clients={clients} dark={dark}
      online={online} busy={busy} act={act} message={msg}
      fetchTraces={() => api('traces/' + snap.runId, token)} />;
  return (
    <section className="console">
      <span className="eyebrow">Faculty access</span>
      <h1>Examiner console</h1>
      <a className="hands-link" href="#hands-on">
        <strong>{lab?'Return to free play':waiting ? 'Choose the next reading' : 'Hands-on demo'}</strong>
        <span>Control a virtual sensor in the home</span>
      </a>
      <p className="mono">Run {snap.runId}</p>
      <p>
        {online ? 'Connected' : 'Disconnected'} · {s} · {snap.samples.length}{' '}
        observations
      </p>
      <div aria-label="Resident connections">
        {!online
          ? 'Client status unavailable'
          : clients.length === 0
            ? 'No resident devices connected'
            : clients.map((c, i) => (
                <p key={i}>
                  {c.display} · sound {c.sound ? 'on' : 'off'}
                </p>
              ))}
      </div>
      <fieldset disabled={busy || !online}>
        <legend>Trial controls</legend>
        <label>
          Private trial
          <select value={trial} onChange={(e) => setTrial(e.target.value)}>
            <option value="kitchen-smoke">Kitchen smoke</option>
            <option value="ordinary-cooking">Ordinary cooking</option>
            <option value="familiar-entry">Return at a familiar hour</option>
            <option value="unusual-entry">Return at an unusual hour</option>
            <option value="kitchen-fire">Kitchen fire</option>
            <option value="lpg-rise">LPG rise</option>
            <option value="stable-gas">Stable gas background</option>
            <option value="entry-item-loss">Possible unauthorized entry</option>
            <option value="ordinary-item-move">Routine item movement</option>
            <option value="voltage-swing">Voltage fluctuation</option>
            <option value="stable-voltage">Ordinary voltage</option>
            <option value="sustained-load">Sustained overload</option>
            <option value="brief-load">Brief load increase</option>
            <option value="short-circuit">Short-circuit drill</option>
            <option value="scheduled-outage">Scheduled interruption</option>
            <option value="distress-signal">Virtual distress signal</option>
            <option value="scheduled-rest">Scheduled rest</option>
            <option value="fall-motion">Possible fall</option>
            <option value="sit-down">Ordinary sitting</option>
          </select>
        </label>
        <label>
          Seed
          <input
            type="number"
            min="0"
            max="2147483647"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
          />
        </label>
        <div className="actions">
          {['start', 'pause', 'resume', 'end', 'repeat', 'reset', 'reveal'].map(
            (a) => {
              const ok =
                a === 'start'
                  ? s === 'ended' || s === 'routine'
                  : a === 'pause'
                    ? s === 'running'
                    : a === 'resume'
                        ? s === 'paused' && !waiting && !lab
                      : a === 'end'
                        ? s === 'running' || s === 'paused'
                        : s === 'ended';
              return (
                <button
                  key={a}
                  disabled={!ok}
                  className={a === 'start' ? 'primary' : ''}
                  onClick={() => act(a)}
                >
                  {a[0].toUpperCase() + a.slice(1)}
                </button>
              );
            },
          )}
        </div>
      </fieldset>
      <p role="status">{msg}</p>
      {s !== 'routine' && snap.samples.length > 0 && (
        <section>
          <button
            disabled={!snap.samples.at(-1)?.circuit}
            onClick={() =>
              setPoint(point == null ? snap.samples.at(-1)!.seq : null)
            }
          >
            {point == null ? 'Show calculation' : 'Hide calculation'}
          </button>
          {recorded && (
            <div className="entry">
              <label>
                Recorded observation
                <select
                  value={recorded.seq}
                  onChange={(e) => setPoint(Number(e.target.value))}
                >
                  {snap.samples.map((s) => (
                    <option key={s.seq} value={s.seq}>
                      {s.seq} · {s.simMs / 1000} s
                    </option>
                  ))}
                </select>
              </label>
              <p>Active power · Single phase · 50 Hz · PF = 1</p>
              <strong>
                {recorded.circuit
                  ? calculation(recorded.circuit)
                  : 'Power data unavailable'}
              </strong>
              <p>
                RMS voltage × sum of branch currents × power factor. Values
                shown are rounded.
              </p>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
function SyncedHistory({
  token,
  open,
  watchAlarm,
}: {
  token: string;
  open: (id:string, in3D:boolean) => void;
  watchAlarm:boolean;
}) {
  const [result, setResult] = useState<{
    enabled: boolean;
    queued: number;
    runs: { runId: string; incidents: number; syncedAt: string }[] | null;
  }>();
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    async function refresh() {
      try {
        const next = await api('synced', token);
        if (cancelled) return;
        setResult(next);
        if (!next.enabled) return;
      } catch {
        if (cancelled) return;
        setResult(undefined);
      }
      timer = window.setTimeout(refresh, 4000);
    }
    void refresh();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [token]);
  if (!result?.enabled) return null;
  return (
    <div className="synced">
      <h2>Synced history</h2>
      <p role="status">
        {result.runs
          ? 'Connected to history service'
          : 'History service unavailable'}{' '}
        · {result.queued} queued
      </p>
      {result.runs?.length === 0 && <p>No synced trials yet.</p>}
      {result.runs?.map((r) => (
        <div className="history-run" key={r.runId}>
        <button onClick={()=>open(r.runId,false)}>
          {r.runId} · {r.incidents}{' '}
          {r.incidents === 1 ? 'incident' : 'incidents'} ·{' '}
          {new Date(r.syncedAt).toLocaleString()}
        </button>
        <button className="history-3d" disabled={watchAlarm} aria-label={'View synced run in 3D '+r.runId.slice(0,8)}
          onClick={()=>open(r.runId,true)}><Icon name="cube" size={16}/>3D replay</button>
        </div>
      ))}
    </div>
  );
}
function Resident({
  inspect,
  setInspect,
  watchAlarm,
  dark,
  snap,
  online,
  token,
  setDeviceSound,
  socket,
}: {
  snap: Snapshot;
  online: boolean;
  token: string;
  setDeviceSound: (value: boolean) => void;
  watchAlarm: boolean;
  inspect:boolean;
  setInspect:(value:boolean)=>void;
  socket: Socket | null;
  dark: boolean;
}) {
  const [selected, select] = useState<string>('kitchen'),
    [cursor, setCursor] = useState<number | null>(null);
  const [archive, setArchive] = useState<Snapshot | null>(null),
    [history, setHistory] = useState<
      { runId: string; status: string; incidents: number; createdAt?:string }[] | null
    >(null),
    [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);
  const [power, setPower] = useState(false);
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null);
  const [engineering, showEngineering] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    [sound, setSound] = useState(false);
  const heard = useRef(new Set<string>()),
    session = useRef('');
  const [pausedReview,remember]=useState<{run:Snapshot;at:number}|null>(null);
  const pendingOpen=useRef(0);
  function openRecording(run:Snapshot,in3D:boolean){
    if(!run.samples.length){setError('No observations were saved for this run.');return;}
    setError('');setArchive(run);setCursor(0);setHistory(null);remember(null);
    setInspect(in3D&&!watchAlarm);
    if(online&&run.status==='ended'&&run.runId!==snap.runId)
      void saveSnapshot(run).catch(()=>setError('This recording could not be saved for offline use.'));
  }
  async function openRun(id:string,in3D:boolean,synced=false){
    const request=++pendingOpen.current;
    try{
      const run=online?await api(synced?'synced/'+id:'runs/'+id+'/replay',token):await cachedRun(id);
      if(run.runId!==id)throw Error('Recording identity mismatch.');
      if(request===pendingOpen.current)openRecording(run,in3D);
    }catch(e){if(request===pendingOpen.current)setError(synced?'Synced replay unavailable. Local recordings remain available.':String(e));}
  }
  useEffect(()=>{if(watchAlarm)++pendingOpen.current;},[watchAlarm]);
  useEffect(()=>{
    if(!sound||!watchAlarm||!audio.current)return;
    const ring=()=>{if(audio.current)tone(audio.current);};
    ring();
    const timer=window.setInterval(ring,4200);
    return ()=>clearInterval(timer);
  },[sound,watchAlarm]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!archive) setCursor(null);
  }, [snap.runId]);
  const replay = archive !== null || cursor !== null;
  const activeId=snap.status!=='ended'?snap.incidents.find(i=>i.recoveredSeq===null)?.id:undefined;
  const previousAlert=useRef(activeId);
  const incoming=!!activeId&&previousAlert.current!==activeId&&online;
  React.useLayoutEffect(()=>{
    if(!online)return;
    previousAlert.current=activeId;
    if(!incoming)return;
    ++pendingOpen.current;
    setHistory(null);
    if(replay){
      if(archive)remember({run:archive,at:cursor??0});
      setArchive(null);setCursor(null);
    }
  },[activeId,online]);
  useEffect(() => {
    const last = snap.samples.at(-1)?.seq;
    for (const i of snap.incidents) {
      if (heard.current.has(i.id)) continue;
      heard.current.add(i.id);
      if (
        !sound ||
        !online ||
        (replay&&!incoming) ||
        last !== i.detectedSeq ||
        session.current !== snap.runId ||
        !audio.current
      )
        continue;
      const ctx = audio.current,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = 640;
      g.gain.setValueAtTime(0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.3);
    }
    session.current = snap.runId;
  }, [snap, sound, online, replay]);
  const view = archive ?? snap;
  const n = Math.min(
      cursor ?? view.samples.length - 1,
      view.samples.length - 1,
    ),
    sample = view.samples[n];
  const household = sample?.household;
  const entry = latestEntry(view.samples, n);
  const focusLiving =
    !!sample?.activity ||
    !!sample?.perimeter || view.samples.slice(0, n + 1).some((s) => s.household?.doorOpen);
  useEffect(() => {
    select(focusLiving ? 'living' : 'kitchen');
  }, [view.runId, focusLiving]);
  const incidents = view.incidents.filter(
    (i) => sample && i.detectedSeq <= sample.seq,
  );
  const incident = incidents.at(-1),
    alarm =
      !!incident &&
      (!incident.recoveredSeq || incident.recoveredSeq > sample.seq);
  useEffect(() => {
    if (incident) select(incident.room);
  }, [incident?.id]);
  const room = rooms.find((r) => r.id === selected)!;
  const rendered = useRef('');
  useEffect(() => {
    if (
      !online ||
      replay ||
      !alarm ||
      !incident ||
      rendered.current === incident.id
    )
      return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (socket?.connected && document.visibilityState === 'visible') {
          rendered.current = incident.id;
          socket.emit('rendered', {
            runId: view.runId,
            incidentId: incident.id,
          });
        }
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [online, replay, alarm, incident?.id, view.runId, socket]);
  const age = sample
    ? Math.max(0, Math.floor((now - Date.parse(sample.receivedAt)) / 1000))
    : 0;
  const resumeReview=pausedReview&&<button className="resume-review" onClick={()=>{
    setArchive(pausedReview.run);setCursor(pausedReview.at);remember(null);setHistory(null);
  }}>Resume saved replay · #{pausedReview.at+1}</button>;
  return (
    <>
    {inspect&&!watchAlarm&&<HomeTour close={()=>setInspect(false)} review={replay?view.runId:undefined}>
      <main className="hands">
        {resumeReview}
        <Studio key={(archive?'archive-':'current-')+view.runId} expanded snap={view} dark={dark} online={online}
          review={{index:cursor,archived:!!archive,seek:setCursor,leave:()=>{setArchive(null);setCursor(null);}}}/>
      </main>
    </HomeTour>}
    <main inert={inspect} aria-hidden={inspect}>
      <div className="heading">
        <div>
          <span className="eyebrow">Resident dashboard</span>
          <h1>Home overview</h1>
        </div>
        <div className="actions">
          <button
            aria-pressed={engineering}
            onClick={async () => {
              showEngineering(!engineering);
              if (engineering) {
                setError('');
                setBenchmark(null);
                return;
              }
              try {
                setBenchmark(await api('benchmark', token));
                setError('');
              } catch (e) {
                setError(String(e));
              }
            }}
          >
            {engineering ? 'Close engineering' : 'Engineering'}
          </button>
          <button
            onClick={async () => {
              try {
                const request=++pendingOpen.current;
                const rows=history?null:online?await api('history',token):await cachedHistory();
                if(request!==pendingOpen.current)return;
                setHistory(rows);
                setError('');
              } catch (e) {
                setError(String(e));
              }
            }}
          >
            Run history
          </button>
        </div>
      </div>
      {!inspect&&resumeReview}
      {error && <p role="alert">{error}</p>}
      {engineering && (
        <Trace run={view} index={n} token={token} online={online} />
      )}
      {engineering && benchmark && <Benchmark data={benchmark} />}
      {history && (
        <section className="history">
          <div className="history-heading"><h2>Saved trials</h2>
            <span>{online?'Laptop':'Offline cache'} · {history.length}</span></div>
          {history.length === 0
            ? 'No trials recorded.'
            : history.map((r) => (
                <div className="history-run" key={r.runId}>
                  <button onClick={()=>openRun(r.runId,false)}>
                    <b>{r.createdAt?new Date(r.createdAt).toLocaleString():r.status}</b>{r.createdAt&&' · '+r.status}
                    {' · '}{r.incidents} {r.incidents===1?'incident':'incidents'}
                    <small>{r.runId}</small>
                  </button>
                  <button className="history-3d" disabled={watchAlarm} onClick={()=>openRun(r.runId,true)}
                    aria-label={'View saved run in 3D '+r.runId.slice(0,8)}>
                    <Icon name="cube" size={17}/>3D replay</button>
                </div>
              ))}
          {online && (
            <SyncedHistory
              token={token}
              open={(id,in3D)=>openRun(id,in3D,true)}
              watchAlarm={watchAlarm}
            />
          )}
        </section>
      )}
      {archive&&<div className="archive-strip">
        <span><b>Saved recording</b> · {archive.runId.slice(0,8)} · {online?'Read only':'Offline'}</span>
        <button disabled={watchAlarm} onClick={()=>setInspect(true)}><Icon name="cube" size={18}/>Inspect in 3D</button>
      </div>}
      <div className="layout">
        <section className="canvasPanel">
          <div className="panelHead">
            <h2>Apartment</h2>
            <button aria-pressed={power} onClick={() => setPower(!power)}>
              Power flow
            </button>
            <span className={'status ' + (alarm ? 'amber' : '')}>
              {replay ? 'Replay' : !online ? 'Disconnected' : view.status}
            </span>
          </div>
          <Plan
            dark={dark}
            effect={
              alarm && (incident.kind === 'fire' || incident.kind === 'smoke')
                ? incident.kind
                : undefined
            }
            selected={selected}
            onSelect={select}
            alarm={alarm ? incident.room : undefined}
            residents={household?.residents}
            previous={view.samples[n - 1]?.household?.residents}
            seq={sample?.seq ?? 0}
            posture={sample?.activity?.posture}
            circuit={power ? sample?.circuit : undefined}
            moving={
              online &&
              !replay &&
              (view.status === 'running' || view.status === 'routine')
            }
          />
          <div className="timeline">
            <label>
              Observation {sample?.seq ?? '—'}{' '}
              <span>
                {sample ? sample.simMs / 1000 + ' s' : 'Awaiting sample'}
              </span>
              <input
                aria-label="Replay observation"
                type="range"
                min={0}
                max={Math.max(0, view.samples.length - 1)}
                value={Math.max(n, 0)}
                disabled={!sample}
                onChange={(e) => setCursor(Number(e.target.value))}
              />
            </label>
            {replay && (
              <button
                onClick={() => {
                  setArchive(null);
                  setCursor(null);
                }}
              >
                Return to live
              </button>
            )}
          </div>
          {sample && view.status !== 'routine' && (
            <details className="event-log">
              <summary>Event timeline</summary>
              {timeline(view, n).map((e) => (
                <button key={e.id} onClick={() => setCursor(e.index)}>
                  <time>{e.time} s</time>
                  {e.label}
                </button>
              ))}
            </details>
          )}
        </section>
        <aside>
          <span className="eyebrow">Room evidence</span>
          <h2>{room.name}</h2>
          {sample?.perimeter&&<section className="perimeter-evidence" aria-live="polite">
            <b>{assessPerimeter(view.samples.slice(0,n+1))?.title}</b>
            <p>{perimeterFacts(sample)}</p>
          </section>}
          <p className="summary">
            {!online && !replay
              ? 'Disconnected · last observation ' + age + ' s ago'
              : incident
                ? alarm
                  ? incident.kind === 'smoke' || !incident.kind
                    ? 'Elevated smoke index'
                    : drillTitle(incident)
                  : 'Readings recovered'
                : selected === 'living' && household
                  ? sample?.activity
                    ? 'Monitoring living room activity'
                    : entry
                      ? entry.review
                        ? 'Review entry time'
                        : 'Familiar entry time'
                      : 'Monitoring the front door'
                  : selected !== 'kitchen'
                    ? household
                      ? 'In this room · ' +
                        household.residents.filter((p) => p.place === selected)
                          .length
                      : 'No sensor stream for this room.'
                    : !sample
                      ? 'Awaiting observation'
                      : 'Monitoring kitchen readings'}
          </p>
          {(power ||
            (incident &&
              ['fault', 'overload', 'fluctuation'].includes(
                incident.kind ?? '',
              ))) &&
            (sample?.circuit ? (
              <div className="power-details">
                <b>{circuitSummary(sample.circuit)}</b>
                <p>
                  Panel fault ·{' '}
                  {sample.circuit.fault == null
                    ? 'Unknown'
                    : sample.circuit.fault
                      ? 'Indicated'
                      : 'None'}
                </p>
                {power && (
                  <>
                    <dl>
                      {sample.circuit.branches.map((b) => (
                        <React.Fragment key={b.room}>
                          <dt>
                            {branchLoads.find((l) => l.room === b.room)?.name}
                          </dt>
                          <dd>{watts(b.powerW)}</dd>
                        </React.Fragment>
                      ))}
                    </dl>
                    <small>Motion shows relative load · 50 Hz · PF 1</small>
                  </>
                )}
              </div>
            ) : (
              <p>Power data unavailable</p>
            ))}
          {selected === 'living' && household && (
            <>
              {sample?.activity && (
                <div className="entry">
                  <b>Resident activity</b>
                  <p>{activityLabel(sample.activity)}</p>
                </div>
              )}
              <dl>
                <dt>Front door</dt>
                <dd>{household.doorOpen ? 'Open' : 'Closed'}</dd>
                <dt>At home</dt>
                <dd>{household.occupants}</dd>
                <dt>Simulated hour</dt>
                <dd>{hourLabel(household.hour)}</dd>
                <dt>Shelf item</dt>
                <dd>
                  {sample.itemPresent == null
                    ? 'Unknown'
                    : sample.itemPresent
                      ? 'Present'
                      : 'Absent'}
                </dd>
              </dl>
              {entry && (
                <div className="entry" role="status">
                  <b>{entry.explanation}</b>
                  {entryComparison(entry).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  <p>
                    {entry.model
                      ? 'Positive contributions raise the score. Negative ones lower it.'
                      : 'Hours seen on fewer than 10% of prior days prompt a quiet review.'}
                  </p>
                  <small>Routine comparison · Observation {entry.seq}</small>
                </div>
              )}
            </>
          )}
          {selected === 'kitchen' && (
            <>
              <dl>
                <dt>
                  Smoke index <small>synthetic</small>
                </dt>
                <dd>{sample?.smokeIndex ?? '—'}</dd>
                <dt>Temperature</dt>
                <dd>{sample?.temperatureC ?? '—'} °C</dd>
                <dt>
                  LPG index <small>synthetic</small>
                </dt>
                <dd>{sample?.gasIndex ?? '—'}</dd>
              </dl>
            </>
          )}
          {incident && sample && (
            <div className="incident" role="status">
              <b>{drillTitle(incident)}</b>
              <p>
                {alarm ? (incident.severity ?? 'Warning') : 'Recovered'} ·{' '}
                {incident.source} · Observation {incident.detectedSeq} (
                {incident.detectedSeq - 1} s)
              </p>
              <p>{incident.evidence}</p>
              <code>{incident.id}</code>
              {visibleContacts(incident, sample.seq).map((c) => (
                <div className="contact" key={c.id}>
                  {c.text}
                </div>
              ))}
            </div>
          )}
          <hr />
          <small>Run ID</small>
          <code>{view.runId}</code>
          <small>Inference</small>
          <p>{view.inference}</p>
          <button
            aria-pressed={sound}
            onClick={async () => {
              if (!sound) {
                audio.current ??= new AudioContext();
                await audio.current.resume();
              }
              setSound(!sound);
              setDeviceSound(!sound);
            }}
          >
            Alert sound {sound ? 'on' : 'off'}
          </button>
        </aside>
      </div>
    </main>
    </>
  );
}
function App() {
  const [home,setHome]=useState(role==='examiner'&&!!desktop);
  const [inspect,setInspect]=useState(false);
  const [watch, setWatch] = useState<WatchState|null>(null);
  const [camera, setCamera] = useState(false);
  useEffect(()=>{
    document.title='Relay Home · '+(home?'Home security':camera?'Theft watch':'Simulation');
  },[home,camera]);
  const [dark, setDark] = useState(
    () => localStorage.getItem('relay-theme') === 'dark',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('relay-theme', dark ? 'dark' : 'light');
  }, [dark]);
  const transport = useRef<Socket | null>(null);
  const sound = useRef(false);
  const [clients, setClients] = useState<ResidentClient[]>([]);
  const [control, setControl] = useState<ExaminerControl | null>(null);
  function setDeviceSound(value: boolean) {
    sound.current = value;
    if (transport.current?.connected)
      transport.current.emit('preferences', {
        display: 'Web dashboard',
        sound: value,
      });
  }
  const [token, setToken] = useState(sessionStorage.getItem(key) ?? ''),
    [snap, setSnap] = useState<Snapshot | null>(null),
    [online, setOnline] = useState(false),
    [status, setStatus] = useState('');
  useEffect(() => {
    if (!token) return;
    const s = io({ auth: { token }, reconnection: true });
    transport.current = s;
    s.on('watch', (data:WatchState)=>{
      setWatch(data);
      if(role==='examiner'&&data.id) {setCamera(true);setHome(false);}
    });
    s.on('connect', () => {
      if (role === 'viewer') setDeviceSound(sound.current);
    });
    if (role === 'examiner') {
      s.on('readiness', setClients);
      s.on('control', setControl);
    }
    s.on('snapshot', (data: Snapshot) => {
      setSnap(data);
      setOnline(true);
      setStatus('');
      if (role === 'viewer')
        saveSnapshot(data)
          .then(() => {
            if (transport.current === s)
              sessionStorage.setItem(recentKey, data.runId);
          })
          .catch(() => setStatus('Device history cache unavailable'));
    });
    s.on('disconnect', () => setOnline(false));
    s.on('connect_error', (e) => {
      setOnline(false);
      setStatus(e.message);
      if (e.message === 'Pair this device') {
        sessionStorage.removeItem(key);
        if (role === 'viewer') sessionStorage.removeItem(recentKey);
        setToken('');
        setSnap(null);
      } else if (role === 'viewer') {
        const recent = sessionStorage.getItem(recentKey);
        if (recent)
          cachedRun(recent)
            .then((cached) => {
              if (transport.current === s && !s.connected)
                setSnap((current) => current ?? cached);
            })
            .catch(() => setStatus('Saved run unavailable'));
      }
    });
    return () => {
      s.disconnect();
      transport.current = null;
    };
  }, [token]);
  const interrupted=!!watch?.id&&(!online||!!watch.alarm||watch.feedLost);
  useEffect(()=>{if(interrupted||!token||camera)setInspect(false);},[interrupted,token,camera]);
  const examiner=snap&&token&&<Examiner expanded={inspect} snap={snap} token={token} online={online} clients={clients} control={control} dark={dark} />;
  const start=()=>{setHome(true);setCamera(false);setInspect(false);};
  if(home&&token&&watch&&snap)return <SecurityHome token={token} dark={dark} toggle={()=>setDark(!dark)}
      camera={()=>{setCamera(true);setHome(false);}} simulate={()=>{location.hash='entry-drills';setHome(false);}}
      online={online} watch={watch}/>;
  return (
    <>
      <header>
        <strong className="wordmark">
          <svg aria-hidden="true" viewBox="0 0 32 32" width="31" height="31" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M4 14 16 4l12 10v12H4Z"/><circle cx="16" cy="18" r="3.4" fill="currentColor" /></svg>Relay Home
        </strong>
        <div className="appearance">
          {desktop&&role==='examiner'&&token&&!watch?.id&&<button className="guard-tab" onClick={start}>Security home</button>}
          {snap&&token&&!camera&&<button className="open-tour" disabled={interrupted} onClick={()=>setInspect(true)}><Icon name="cube"/>3D home</button>}
          {role==='examiner'&&watch&&token&&(!desktop||!camera)&&<button className="guard-tab" disabled={!!watch.id}
            onClick={()=>setCamera(!camera)}>{camera?'Back to trials':'Theft watch'}</button>}
          <span>{camera&&role==='examiner'?'Local camera':'Simulation'}</span>
          <button
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={() => setDark(!dark)}
          >
            {dark ? '☀ Light' : '☾ Dark'}
          </button>
        </div>
      </header>
      {role==='examiner'&&inspect&&token&&snap&&!camera&&<HomeTour close={()=>setInspect(false)}>
        {examiner}
      </HomeTour>}
      {role==='viewer'&&watch?.id&&<div className={'watch-banner '+(interrupted?'danger':'')} role="alert">
        <strong>Live camera</strong> · {!online?'Status unavailable':watch.feedLost?'Feed interrupted':watch.alarm?watchLabels[watch.alarm]:'Watch armed'}
        {watch.feedLost&&watch.alarm&&watch.alarm!=='lost'?' · '+watchLabels[watch.alarm]:''}
      </div>}
      {!token ? (
        <Pair
          done={(t) => {
            sessionStorage.setItem(key, t);
            setToken(t);
          }}
        />
      ) : !snap ? (
        <p className="waiting" role="status">
          {status || 'Connecting to the laptop…'}
        </p>
      ) : role==='examiner'&&camera&&watch ? (
        <><Watch watch={watch} online={online} send={data=>api('watch',token,data)}
          cameraApi={data=>api('watch/camera',token,data)} linkPhone={()=>api('watch/link',token,{})} />
          <BrowserAccess token={token}/></>
      ) : role === 'examiner' ? (
        inspect?null:examiner
      ) : (
        <>
          {status && online && <p role="status">{status}</p>}
          <Resident
            inspect={inspect}
            setInspect={setInspect}
            watchAlarm={!!interrupted}
            dark={dark}
            snap={snap}
            token={token}
            online={online}
            setDeviceSound={setDeviceSound}
            socket={transport.current}
          />
        </>
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
