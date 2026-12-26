import test from 'node:test';
import assert from 'node:assert/strict';
import {measureCircuit,referenceCircuit,stepBreaker,closedBreaker} from '../packages/core/src/electrical-lab';

test('sampled sinusoidal power, 1e-8 absolute tolerance, whole cycles and zero load',()=>{
  for(const frequency of [50,60,47]){
    const m=measureCircuit({...referenceCircuit,frequency});
    for(const [value,want] of [[m.vrms,230],[m.irms,5],[m.watts,575],[m.va,1150],[m.pf!,0.5]])
      assert.ok(Math.abs(value-want)<1e-8);
    assert.equal(m.waves.length,512);
  }
  const zero=measureCircuit({...referenceCircuit,amps:0});
  assert.equal(zero.watts,0);assert.equal(zero.va,0);assert.equal(zero.pf,null);
  assert.throws(()=>measureCircuit({...referenceCircuit,amps:NaN}));
});
test('independent timers reject transients, require a safe manual reset, latch sustained faults',()=>{
  const safe=measureCircuit(referenceCircuit);
  for(const [voltage,amps,limit,label] of [[185,5,500,'Undervoltage'],[265,5,500,'Overvoltage'],[230,12,300,'Overcurrent']] as const){
    const fault=measureCircuit({...referenceCircuit,voltage,amps});
    const brief=stepBreaker(closedBreaker,fault,limit-1);
    assert.equal(brief.cause,undefined);
    assert.deepEqual(stepBreaker(brief,safe,1),{...closedBreaker,pending:undefined,cause:undefined});
    const trip=stepBreaker(brief,fault,1);
    assert.equal(trip.cause,label);
    assert.equal(stepBreaker(trip,fault,0,true).cause,label);
    assert.equal(stepBreaker(trip,safe,5000).cause,label);
    assert.equal(stepBreaker(trip,safe,0,true).cause,undefined);
  }
  const first=stepBreaker(closedBreaker,{vrms:185,irms:5},400);
  assert.equal(stepBreaker(first,{vrms:260,irms:5},100).cause,undefined);
  assert.equal(stepBreaker(closedBreaker,{vrms:255,irms:10},1000).cause,undefined);
});
