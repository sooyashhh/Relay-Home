import test from 'node:test';
import assert from 'node:assert/strict';
import {recoveryGate} from '../packages/core/src/recovery-gate';
import {defaultGate} from '../packages/core/src/gate';
import {adapter,personSession,providerOptions} from '../scripts/windows/person-session';
import {Tensor} from 'onnxruntime-node';
import {resolve} from 'node:path';

const path=[.2,.26,.32,.38,.44,.50,.56,.62,.68];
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
