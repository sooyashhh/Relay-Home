import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultGate,gateTracker,type Foot} from '../packages/core/src/gate';
import {personBoxes} from '../scripts/windows/models';

const strong=(x:number,y=.62):Foot=>({x,y,height:.38,confidence:.84});
const weak=(x:number,y=.62):Foot=>({...strong(x,y),confidence:.31,support:true});

test('partial boxes support only a qualified track, never a new or unconfirmed alert',()=>{
  const run=(frames:Foot[])=>{
    const tick=gateTracker(defaultGate);
    return frames.flatMap((p,i)=>tick([p],200*i));
  };
  const covered=[weak(.42),weak(.49),weak(.56),weak(.61)];
  assert.deepEqual(run([weak(.23),weak(.31),...covered,strong(.68)]),[]);
  assert.deepEqual(run([strong(.23),strong(.31),...covered]),[]);
  assert.deepEqual(run([strong(.23),strong(.31),...covered,strong(.68)]),
    [{trackId:1,ordinal:1,confidence:.84}]);
  assert.deepEqual(run([strong(.23),strong(.31),...covered,weak(.62),weak(.64),strong(.68)]),[]);
});
test('two nearby approaches survive alternating strong boxes and reorder without duplicate crossings',()=>{
  const tick=gateTracker(defaultGate);
  const out=[.2,.27,.35,.43,.51,.58,.65,.72,.79].flatMap((x,i)=>{
    const pair=[(i===3||i===5?weak:strong)(x,.58),(i===4||i===6?weak:strong)(x-.04,.65)];
    return tick(i%2?pair.reverse():pair,i*200);
  });
  assert.deepEqual(out.map(e=>e.trackId).sort(),[1,2]);
  assert.ok(out.every(e=>e.confidence===.84));
});
test('weaker boxes stay out of presence and duplicate suppression keeps the strongest',()=>{
  const box={x:90,y:170,w:30,h:80,score:.9};
  const {bodies,support}=personBoxes([box,{...box,score:.4},{...box,x:132,score:.3},{...box,x:199,score:.1}]);
  assert.deepEqual(bodies,[box]);
  assert.deepEqual(support.map(b=>b.x),[132]);
});
test('a misleading partial detection cannot erase a confirmed direct crossing',()=>{
  const tick=gateTracker(defaultGate);
  const out=[strong(.23),strong(.31),weak(.22),strong(.51),strong(.56),strong(.63)]
    .flatMap((p,i)=>tick([p],200*i));
  assert.equal(out.length,1);
  assert.equal(out[0].confidence,.84);
  tick.interrupt();
  assert.equal([.23,.31,.42,.51,.58,.65].flatMap((x,i)=>tick([strong(x)],1200+i*200)).length,1);
});
