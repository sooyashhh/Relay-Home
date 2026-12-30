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

test('the earliest relay deadline wins even when a large step spans both deadlines',()=>{
  const low={vrms:185,irms:5},both={vrms:185,irms:14};
  for(const delay of [0,100,200,201,400,499]){
    const start=stepBreaker(closedBreaker,low,delay);
    const end=stepBreaker(start,both,500);
    let fine=start;
    for(let i=0;i<500;i++)fine=stepBreaker(fine,both,1);
    assert.deepEqual(end,fine);
    assert.equal(end.cause,delay>200?'Undervoltage':'Overcurrent');
    assert.equal(end.current,Math.min(500-delay,300));
    assert.equal(end.elapsed,Math.min(500,300+delay));
  }
});
test('the AC power triangle conserves apparent power over leading and lagging loads',()=>{
  for(const phase of [-90,-30,0,30,60,90]){
    const m=measureCircuit({...referenceCircuit,phase});
    assert.ok(Math.abs(Math.hypot(m.watts,m.vars)-m.va)<1e-8);
    assert.equal(Math.sign(m.vars),Math.sign(phase));
    if(phase===60)assert.ok(Math.abs(m.vars-575*Math.sqrt(3))<1e-8);
  }
  assert.equal(measureCircuit({...referenceCircuit,amps:0}).vars,0);
});

test('an invalid RMS measurement cannot clear a latched trip',()=>{
  const latched=stepBreaker(closedBreaker,{vrms:230,irms:14},300);
  assert.equal(latched.cause,'Overcurrent');
  for(const [vrms,irms] of [[230,-1],[-1,5],[NaN,0],[230,Infinity]]){
    assert.throws(()=>stepBreaker(latched,{vrms,irms},0,true));
    assert.equal(latched.cause,'Overcurrent');
  }
});

test('alternating voltage faults and limit equality do not accumulate a trip',()=>{
  for(const vrms of [190,255]){
    assert.equal(stepBreaker(closedBreaker,{vrms,irms:10},10000).cause,undefined);
  }
  const sag=stepBreaker(closedBreaker,{vrms:189,irms:10},499);
  const swell=stepBreaker(sag,{vrms:256,irms:10},499);
  assert.equal(swell.cause,undefined);
  assert.equal(stepBreaker(swell,{vrms:256,irms:10},1).cause,'Overvoltage');
});

test('four-cycle sample grid agrees with sinusoidal RMS, energy, phase and apparent power',()=>{
  let count=0;
  for(const frequency of [40,47,50,60,65])for(const voltage of [0,190,230,255,300])
    for(const amps of [0,5,10,14,20])for(const phase of [0,30,60,90]){
      const m=measureCircuit({frequency,voltage,amps,phase});
      const angle=phase*Math.PI/180,s=voltage*amps;
      const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
      assert.equal(m.rate,frequency*128);
      near(m.waves.at(-1)!.t+1/m.rate,4/frequency);
      near(m.waves[32].v,Math.SQRT2*voltage);
      near(m.waves[0].a,-Math.SQRT2*amps*Math.sin(angle));
      near(m.vrms,voltage);near(m.irms,amps);near(m.va,s);
      near(m.watts,s*Math.cos(angle));near(m.vars,s*Math.sin(angle));
      near(Math.hypot(m.watts,m.vars),m.va);
      near(m.waves.reduce((j,p)=>j+p.v*p.a/m.rate,0),s*Math.cos(angle)*4/frequency);
      if(s)near(m.pf!,Math.cos(angle));else assert.equal(m.pf,null);
      count++;
    }
  assert.equal(count,500);
});
