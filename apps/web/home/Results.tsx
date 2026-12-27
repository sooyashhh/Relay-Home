import React,{useState} from 'react';

// Fixed run pair and held-out audit in evidence/entry. Do not mix these
// counts with any household's recordings or the currently active camera.
const profiles=[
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
export default function Results(){
  const [index,select]=useState(0);
  const p=profiles[index];
  return <section className="study-results">
    <div className="section-title"><span className="badge">Measured · Recorded inputs</span>
      <h1>Bench results</h1></div>
    <div className="columns">
      <div className="stack">
        <div className="switcher" role="group" aria-label="Experiment">{profiles.map((r,i)=>
          <button key={r.name} aria-pressed={i===index} onClick={()=>select(i)}>{r.name}</button>)}</div>
        <div aria-live="polite" className="finding"><h2>{p.title}</h2><strong>{p.value}</strong><p>{p.sub}</p></div>
        <div className="spread"><small>Before</small><small className="lav">After</small></div>
        {p.rows.map(([label,a,b])=><div key={label} className="metric">
          <div className="spread"><b>{label}</b><span>{a} → <b className="lav">{b}</b></span></div>
          <div aria-hidden="true"><i style={{width:(100*a/Math.max(a,b))+'%'}}/><i style={{width:(100*b/Math.max(a,b))+'%'}}/></div>
        </div>)}
        <small>Each pair uses its own scale starting at zero.</small>
      </div>
      <aside className="panel"><h2>How we measured</h2><p>{p.method}</p>
        <h2>What this means</h2><p>{p.note}</p>
        <small>28 December 2026 · Local experiment archive</small></aside>
    </div>
  </section>;
}
