import React,{useState} from 'react';
import {smokeLimit} from '@relay/core';
import {drill,replaySmoke} from './alert-study';

export default function AlertStudy(){
  const [last,choose]=useState<number|null>(drill.readings[3]);
  const {samples,original,delayMs,receipts}=replaySmoke(last);
  return <div className="alert-study stack">
    <div className="finding" aria-live="polite">
      <h2>Kitchen smoke</h2>
      <strong>{delayMs!==null?delayMs/1000+' s':last===null?'No data':'No alert'}</strong>
      <p>{delayMs!==null?'Simulated time from first change to warning.':last===null?
        'The last reading is missing. Smoke cannot be ruled out.':'Only one reading reached the threshold.'}</p>
    </div>
    <div className="stack">
      <div className="spread"><b>Last reading</b><small>Index limit · {smokeLimit}</small></div>
      <div className="switcher" role="group" aria-label="Last reading">
        {([drill.readings[3],44,null] as const).map(value=>
          <button key={String(value)} aria-pressed={value===last} onClick={()=>choose(value)}>
            {value===null?'Missing':value===44?'Try 44':'Restore 56'}
          </button>)}
      </div>
      <div className="spread">{samples.map(({seq,smokeIndex},i)=>
        <div className="smoke-sample" key={seq}>
          <b className={smokeIndex!==null&&smokeIndex>=smokeLimit?'lav':''}>{smokeIndex??'—'}</b>
          <small>+{i*drill.intervalMs/1000} s</small>
        </div>)}</div>
      <small>Two consecutive readings at or above {smokeLimit} trigger the rule. These simulated values have no calibrated smoke units.</small>
    </div>
    <aside className="panel">
      <span className="badge">{original?'Archived drill':'Changed input'} · No dispatch</span>
      <h2>{original?'Device receipts':'No test delivery'}</h2>
      {receipts.map(r=><div className="spread" key={r.device}><b>{r.device}</b><span>{r.ms} ms</span></div>)}
      <p>{original?'These round trips measured when each test screen reported showing the warning. They use a separate clock. No person confirmed seeing it.':
        'Only the archived drill has measured receipts. Restore 56 to inspect them.'}</p>
    </aside>
  </div>;
}
