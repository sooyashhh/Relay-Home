import React,{useState} from 'react';
import AlertStudy from './AlertStudy';

// Fixed run pair and held-out audit in evidence/entry. Do not mix these
// counts with any household's recordings or the currently active camera.
const earlier=[
  {name:'CPU',title:'CPU time',value:'19% less',sub:'Sampled process CPU time in one paired test',
    rows:[['CPU seconds',160.09,129.89],['Elapsed seconds',97.74,104.89],['Aligned previews in 45 s',187,222],['Peak working set · MiB',1712,1710]],
    method:'Two concurrent local replays on Windows. Night RTSP and HTTPS phone upload with real CPU inference. Process sampling can miss short-lived work.',
    note:'Elapsed time increased by 7.15 s. The phone run made 197 of 199 calls after the change and 199 before. Both produced four full-height entries. This is a single run pair.'},
  {name:'Night',title:'Night observations',value:'+10',sub:'Additional matched observations across 6,125 labels',
    rows:[['Matched observations',2388,2398],['False positives',468,468],['Missed observations',3737,3727],['Incorrect track links',85,85]],
    method:'PersonPath22 scenes 157 and 195. Recorded night streets, sampled at 5 Hz. The RTX path checks uncertain markers against a second detector.',
    note:'Precision 83.61% → 83.67%. Recall 38.99% → 39.15%. Repeated views of the same people count separately. The alert rule is unchanged. Residential accuracy remains unmeasured.'},
  {name:'Delay',title:'Delayed inference',value:'177',sub:'Aligned previews within 45.04 seconds after the fix',
    rows:[['Aligned previews',9,177],['Time observed · s',65,45.04]],
    method:'Controlled stress on the same night replay. Each response took at least 200 ms including actual inference. Pre-fix capture timed out after 65 s.',
    note:'Different observation lengths. The earlier run did not reach 50 aligned reads. The updated run reached 50 in 15.746 s. An aligned preview is a result shown on its own pixels, not a detection score.'}
] as const;
// Updated stress results in preview-stress.csv. Crossing totals use both
// directions from pp157 and pp195 in low-light-events.csv.
const latest=[
  {...earlier[0],value:'27% less',sub:'Sampled CPU time in one run pair. Elapsed time rose by 8.783 s.',
    rows:[['CPU seconds',160.09,117.19],['Elapsed seconds',97.742,106.525],['Aligned previews in 45 s',187,249],['Peak working set · MiB',1712,1690]],
    note:'The worker takes the latest frame when ready. Each marker stays on the frame it describes. Both runs completed 199 uploads and recorded four test entries. Results depend on system load.'},
  earlier[1],
  {...earlier[2],value:'200',sub:'Aligned previews in 45.033 s with a delayed worker',
    rows:[['Aligned previews',9,200],['Time observed · s',65.01,45.033]],
    note:'The original run timed out before 50 aligned previews. The revised run reached 50 in 13.503 s. This counts distinct frames with matching analysis. It measures preview availability, not detection accuracy.'}
] as const;
const crossings={
  title:'Night crossings',value:'10 of 20',sub:'True crossings matched by each detector across two night streets',
  rows:[['Correct events',10,10],['False positives',9,11],['Missed events',10,10],['Precision · %',52.63,47.62]],
  method:'PersonPath22 scenes 157 and 195. Compare both travel directions against independently labelled tracks. Each event can match once.',
  note:'Both detectors reached 50% recall. M missed all three crossings in scene 195. Nano caught one there. The extra display markers cannot trigger an alarm. Home performance is still unknown.'
} as const;
export default function Results(){
  const [index,select]=useState(0);
  const [archive,showArchive]=useState(false);
  const [events,showEvents]=useState(false);
  const night=index===1;
  const byDetector=night&&events;
  const alert=index===latest.length;
  const p=byDetector?crossings:(archive?earlier:latest)[index];
  return <section className="study-results">
    <div className="section-title"><span className="badge">{alert?'Simulation · Archived drill':'Measured · Recorded inputs'}</span>
      <h1>Bench results</h1></div>
    <div className="columns">
      <div className={alert?"with-alert":"stack"}>
        <div className="switcher" role="group" aria-label="Experiment">{latest.map((r,i)=>
          <button key={r.name} aria-pressed={i===index} onClick={()=>select(i)}>{r.name}</button>)}
          <button aria-pressed={alert} onClick={()=>select(latest.length)}>Alert</button>
        </div>
        {alert?<AlertStudy/>:<>
        <div aria-live="polite" className="finding"><h2>{p.title}</h2><strong>{p.value}</strong><p>{p.sub}</p></div>
        <div className="spread"><small>{byDetector?'Nano':night?'M alone':'Baseline'}</small>
          <button className="comparison" onClick={()=>night?showEvents(!events):showArchive(!archive)}>
            {night?(events?'See observations':'See crossings'):(archive?'See latest run':'See earlier run')}
          </button>
          <small className="lav">{byDetector?'M':night?'Supported':archive?'Earlier':'Latest'}</small></div>
        {p.rows.map(([label,a,b])=><div key={label} className="metric">
          <div className="spread"><b>{label}</b><span>{a} → <b className="lav">{b}</b></span></div>
          <div aria-hidden="true"><i style={{width:(100*a/Math.max(a,b))+'%'}}/><i style={{width:(100*b/Math.max(a,b))+'%'}}/></div>
        </div>)}
        <small>Each pair uses its own scale starting at zero.</small></>}
      </div>
      {!alert&&<aside className="panel"><h2>How we measured</h2><p>{p.method}</p>
        <h2>What this means</h2><p>{p.note}</p>
        <small>{night||archive?'28':'29'} December 2026 · Local experiment archive</small></aside>}
    </div>
  </section>;
}
