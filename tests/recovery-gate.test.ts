import test from 'node:test';
import assert from 'node:assert/strict';
import {recoveryGate} from '../packages/core/src/recovery-gate';
import {defaultGate,gateTracker} from '../packages/core/src/gate';
import {directionalDetector} from '../scripts/windows/directional-detector';
import {workerDeadline} from '../scripts/windows/vision';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {adapter,personSession,providerOptions} from '../scripts/windows/person-session';
import {Tensor} from 'onnxruntime-node';
import {resolve} from 'node:path';

const path=[.2,.26,.32,.38,.44,.50,.56,.62,.68];
test('only the initial directional network preview can use the cold graph budget',()=>{
  const sample={action:'sample' as const,session:'preview-network-fixture',directional:true};
  assert.equal(workerDeadline(sample,true,'models'),15000);
  assert.equal(workerDeadline({...sample,session:'preview-wifi-fixture'},true,'models'),15000);
  assert.equal(workerDeadline(sample,false,'models'),8000);
  assert.equal(workerDeadline(sample,true,''),8000);
  assert.equal(workerDeadline({...sample,session:'armed'},true,'models'),8000);
  assert.equal(workerDeadline({...sample,directional:false},true,'models'),8000);
});
test('a line crossing cannot splice Nano and wide-model tracks',()=>{
  for(const start of ['nano','wide'] as const){
    const next=start==='nano'?'wide':'nano';
    const tick=gateTracker(defaultGate);
    const step=(x:number,i:number,source:'nano'|'wide')=>tick([{x,y:.58,confidence:.85,height:.38}],i*200,source);
    assert.deepEqual(path.flatMap((x,i)=>step(x,i,i<5?start:next)),[]);
    const first=path.flatMap((x,i)=>step(x,i+20,next));
    const second=path.flatMap((x,i)=>step(x,i+30,start));
    assert.equal(first.length,1);assert.equal(second.length,1);
    assert.notEqual(first[0].trackId,second[0].trackId);
  }
});
test('an absent or unverified M file cannot replace Nano',async()=>{
  const dir=mkdtempSync(resolve(tmpdir(),'relay-directional-'));
  const name=resolve(dir,'yolox_m.onnx');
  try{
    assert.equal(await directionalDetector(dir)('',0),undefined);
    writeFileSync(name,'not a verified model');
    const detect=directionalDetector(dir);
    assert.equal(await detect('',undefined),undefined);
    assert.equal(await detect('',0),undefined);
    assert.equal(await detect('',0),undefined);
  }finally{unlinkSync(name);rmdirSync(dir);}
});
function run(block=-1,missing=-1,interrupt=-1,second=true){
  const gate=recoveryGate(defaultGate);
  return path.flatMap((x,i)=>{
    const b=[{x:416*x,y:160,h:160,score:.8}];
    if(i===interrupt)gate.interrupt();
    return gate(i===block,i===missing?undefined:[b,second?b:[]],416,416,i*200);
  });
}
test('supplementary crossing requires agreement, no recent primary and continuous analysis',()=>{
  const hits=run();
  assert.equal(hits.length,1);
  assert.ok(hits[0].trackId>2**33);
  assert.deepEqual(run(4),[]);
  assert.deepEqual(run(-1,4),[]);
  assert.deepEqual(run(-1,-1,4),[]);
  assert.deepEqual(run(-1,-1,-1,false),[]);
});
test('explicit DirectML selection, no automatic activation or invalid adapter parsing',()=>{
  assert.equal(adapter('dml:0'),0);
  for(const setting of [undefined,'','0','dml:-1','dml:32','cuda','dml:00'])
    assert.equal(adapter(setting),undefined);
  assert.deepEqual(providerOptions().executionProviders,['cpu']);
  assert.equal(providerOptions().intraOpNumThreads,1);
  assert.equal(providerOptions(0).intraOpNumThreads,2);
  assert.equal(providerOptions(0).enableMemPattern,false);
  assert.equal(providerOptions(0).executionMode,'sequential');
});
test('unavailable DirectML adapter retries real inference on CPU and stays there',async()=>{
  const model=personSession(resolve('apps/vision/person.onnx'),9999);
  const frame=new Tensor('float32',new Float32Array(416*416*3).fill(114),[1,3,416,416]);
  try{
    const first=await model.infer(frame);
    assert.equal(first.length,3549*85);
    assert.equal(model.status.provider,'cpu');
    assert.equal(model.status.failed,true);
    assert.deepEqual(await model.infer(frame),first);
  }finally{frame.dispose();await model.close();}
});
