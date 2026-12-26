import test from 'node:test';
import assert from 'node:assert/strict';
import { trials, policies, evaluate, score, type Result } from '../scripts/entry-evaluation';

test('comparison uses repeatable independent labels and separate denominators',()=>{
  const cases=trials();
  assert.deepEqual(cases,trials());
  assert.equal(new Set(cases.map(t=>t.id)).size,120);
  assert.equal(cases.filter(t=>t.entry).length,50);
  assert.equal(cases.filter(t=>!t.entry).length,70);
  assert.ok(cases.every(t=>t.frames.length===9 && t.frames[0].at===0 &&
    t.frames.slice(1).every((frame,i)=>frame.at>t.frames[i].at)));
  const example=(entry:boolean,firstMs:number|null):Result=>({
    id:'example',scenario:'example',entry,firstMs,policy:'motion',alarms:firstMs===null?0:1,
  });
  assert.deepEqual(score([example(true,0),example(true,150),example(false,1),example(true,null),example(false,null)]),
    {tp:2,fp:1,fn:1,tn:1,precision:2/3,recall:2/3,median:75,p95:150});
  assert.deepEqual(score([example(false,null)]),
    {tp:0,fp:0,fn:0,tn:1,precision:null,recall:null,median:null,p95:null});
});

test('replay compares all three policies on the same frames including missed entries',async()=>{
  for(const [name,expected] of [
    ['walk-in',[1,1,1]],['walk-out',[1,1,0]],['moving-shadow',[1,0,0]],['late-detection',[1,1,0]],
  ] as const){
    const t=trials().find(t=>t.scenario===name)!;
    const original=structuredClone(t);
    const counts=[];
    for(const policy of policies)counts.push((await evaluate(t,policy)).alarms);
    assert.deepEqual(counts,expected);
    assert.deepEqual(t,original);
  }
});
