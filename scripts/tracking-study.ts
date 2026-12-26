import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {defaultGate,gateTracker} from '@relay/core';
import {measureCircuit,referenceCircuit} from '../packages/core/src/electrical-lab';

const dir='.relay-cache/tracking-study';
mkdirSync(dir,{recursive:true});
const history=readFileSync('evidence/entry/synthetic-policy-trials.csv','utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
assert.equal(history.length,360);
const methods=['motion','person','directional'];
for(const id of new Set(history.map(r=>r[1]))){
  const group=history.filter(r=>r[1]===id);
  assert.deepEqual(group.map(r=>r[4]),methods);
  assert.equal(new Set(group.map(r=>r.slice(0,4).join())).size,1);
}
for(const [i,policy] of methods.entries()){
  const values=history.filter(r=>r[4]===policy);
  const count=(entry:boolean,alarm:boolean)=>values.filter(r=>(r[3]==='true')===entry&&(+r[6]>0)===alarm).length;
  assert.deepEqual([count(true,true),count(false,true),count(true,false),count(false,false)],
    [[50,60,0,10],[50,50,0,20],[31,10,19,60]][i]);
}
const m=measureCircuit(referenceCircuit);
for(const [actual,expected] of [[m.vrms,230],[m.irms,5],[m.va,1150],[m.watts,575],[m.pf!,0.5],[m.rate,6400]])
  assert.ok(Math.abs(actual-expected)<1e-8);

const names=['two-in','three-in','opposing','four-mixed','near-pass','scale-swap','hidden-swap',
  'exit-only','short-gap','late-view','quick','crowd-return'];
const labels=[[1,2],[1,2,3],[1],[1,3],[],[],[],[],[1],[1],[1],[]];
const rows=['source,case,scene,expected,observed,matched,missed,extra,first_ms,input_sha256'];
// IDs follow initial observation order. Replacement subjects start inside.
// Score per actor, including duplicate crossings. No actor label reaches the tracker.
for(const [s,name] of names.entries())for(let i=0;i<12;i++){
  const step=145+13*i;
  const frames=Array.from({length:13},(_,j)=>{
    const u=Math.min(1,j/9),x=.17+.59*u,b=.82-.61*u;
    const point=(x:number,y:number,height:number)=>({
      x:x+.008*Math.sin(i+j*2+y),y:y+.006*Math.cos(i*2-j),height:height*(1+.02*Math.sin(i+j)),confidence:.85+.06*Math.cos(i+j)
    });
    const a=point(x,.56,.39),out=point(b,.56+.004*i,.22);
    const second=point(.12+.64*u,.68,.52);
    const incoming=point(.24+.43*u,.41,.28);
    const cases=[
      [a,second],[a,second,incoming],[a,out],
      [a,out,incoming,point(b,.73,.44)],
      [point(.26+.14*Math.sin(u*Math.PI),.3+.47*u,.23),point(.64-.12*Math.sin(u*Math.PI),.75-.46*u,.48)],
      j<5?[a]:j===5?[]:[point(x,.56,.19)],
      j===5?[]:[a],
      [out,point(b,.38,.31)],
      j===5?[]:[a],
      j<6?[]:[a],
      [point(Math.min(.85,.14+j*.2),.7,.42)],
      [point(.24+.16*Math.sin(u*Math.PI),.58,.31),point(.72-.2*Math.sin(u*Math.PI),.58,.47),point(.33,.72,.23)]
    ];
    const people=cases[s];
    if(j>0&&(i+j)%2)people.reverse();
    return {at:j*step,people};
  });
  const hash=createHash('sha256').update(JSON.stringify(frames)).digest('hex');
  const tick=gateTracker(defaultGate);
  const events=frames.flatMap(f=>tick(f.people,f.at).map(c=>({id:c.trackId,at:f.at})));
  const truth=labels[s],observed=events.map(c=>c.id);
  const matched=truth.filter(id=>observed.includes(id)).length;
  rows.push(['synthetic',name+'-'+i,name,truth.join('+')||'-',observed.join('+')||'-',matched,
    truth.length-matched,observed.length-matched,events[0]?.at??'',hash].join(','));
}
writeFileSync(dir+'/study.csv',rows.join('\n')+'\n');
console.log('PASS historical 360 decisions, electrical reference, 144 synthetic multi-person trials');
