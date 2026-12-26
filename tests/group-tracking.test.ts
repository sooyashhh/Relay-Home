import test from 'node:test';
import assert from 'node:assert/strict';
import {associate} from '../packages/core/src/association';
import {defaultGate,feet,gateTracker} from '../packages/core/src/gate';
import {suppressBoxes} from '../scripts/windows/models';

test('global assignment avoids greedy dead ends and permits unmatched observations',()=>{
  assert.deepEqual(associate([[.02,.04],[.03,Infinity],[Infinity,Infinity]],.45),[1,0,-1]);
  assert.deepEqual(associate([[],[]],.45),[-1,-1]);
  assert.deepEqual(associate([[.5],[.6]],.45),[-1,-1]);
  assert.deepEqual(associate([],1),[]);
});
test('body suppression handles crowds without changing face limits or duplicating boxes',()=>{
  const boxes=Array.from({length:15},(_,i)=>({x:15+i*25,y:120,w:20,h:80,score:1-i*.02}));
  const people=suppressBoxes([...boxes,{...boxes[0],score:.9}],false);
  assert.equal(people.length,12);
  assert.equal(new Set(people.map(b=>b.x)).size,12);
  assert.equal(suppressBoxes([...boxes],true).length,2);
  assert.equal(feet(people,832,416,true)[0].height,80/208);
});
const person=(x:number,height:number,y=.66)=>({x,y,height,confidence:.83});
test('simultaneous opposing paths retain IDs after reordering and a dropped observation',()=>{
  const track=gateTracker(defaultGate);
  const ids=[.19,.26,.32,.39,.46,.53,.6,.67,.74].flatMap((x,j)=>{
    const frame=[person(x,.38),person(.93-x,.57),person(x,.3,.4)];
    if(j===4)frame.shift();
    return track(j%2?frame.reverse():frame,j*230);
  }).map(c=>c.trackId);
  assert.deepEqual(ids.sort(),[1,3]);
});
test('a sharply different person does not inherit an outside anchor',()=>{
  const track=gateTracker(defaultGate);
  const result=[.23,.29,.36,.41,.5,.59,.68].flatMap((x,j)=>track([person(x,j<4?.21:.52)],j*210));
  assert.deepEqual(result,[]);
});
test('interpolated dwell requires two outside samples and enough time before crossing',()=>{
  const run=(ms:number)=>{
    const track=gateTracker(defaultGate);
    return [.16,.32,.51,.64,.73,.8,.85].flatMap((x,i)=>track([person(x,.48)],i*ms));
  };
  assert.equal(run(155).length,1);
  assert.equal(run(90).length,0);
});
