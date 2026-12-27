import test from 'node:test';
import assert from 'node:assert/strict';
import {reference} from '../scripts/caviar-study';
import {defaultGate,gateTracker} from '../packages/core/src/gate';
import {mergeCrops,tileSize} from '../scripts/night-tiles';
import {wideInput} from '../scripts/windows/wide-person';

test('reference timing uses source frame rate without changing 25 Hz studies',()=>{
  const labels=[.4,.48,.5,.52,.56].map(x=>[{x,y:.5,id:1,height:.4}]);
  assert.deepEqual(reference(labels,'right'),[80]);
  assert.deepEqual(reference(labels,'right',30),[67]);
  assert.throws(()=>reference(labels,'right',0));
});
test('a crop never interpolates pixels from the other side or letterbox',()=>{
  const image=Buffer.alloc(416*416*4,99);
  for(let y=0;y<234;y++)image.fill(17,(416*y+182)*4,(416*y+416)*4);
  const input=wideInput(image,182,234);
  try{assert.ok(input.data.every(p=>p===17));}finally{input.dispose();}
  assert.throws(()=>wideInput(image,183,234));
});
test('tile ownership, clipped edges, confidence and duplicate suppression',()=>{
  const b=(x:number,score=.8,w=16)=>({x,y:160,w,h:80,score});
  const base=b(90,.7);base.y=90;base.w=9;base.h=45;
  const left=[b(160,.96),b(80),b(400),b(60,.49),b(360,.81,130)];
  const right=[b(16),b(64,.9),b(100,.8,220)];
  const result=mergeCrops([base],[left,right]);
  assert.deepEqual(result.map(v=>v.x),[90,182+64*tileSize/416,45]);
  assert.equal(result[0],base);
  assert.throws(()=>mergeCrops([],[]));
});
test('dense tracking has an explicit bound and the deployed limit remains twelve',()=>{
  function run(limit?:12|32){
    const gate=gateTracker(defaultGate,limit);
    return [.22,.28,.34,.41,.48,.55,.62,.69].flatMap((x,i)=>gate(
      Array.from({length:36},(_,n)=>({x,y:.18+n*.019,height:.09,confidence:.92})),200*i));
  }
  assert.equal(run().length,12);
  assert.deepEqual(run(),run(12));
  assert.equal(run(32).length,32);
});

test("a distant replacement is not a crossing, but motion and a short occlusion are",()=>{
  function feed(xs:(number|null)[],aspect?:number,height=.08){
    const t=gateTracker(defaultGate,12,aspect);
    return xs.flatMap((x,i)=>t(x===null?[]:[{x,y:.55,confidence:.88,height}],200*i));
  }
  const swap=[.39,.39,.39,.39,.54,.54,.54,.54];
  assert.equal(feed(swap).length,1);
  assert.equal(feed(swap,16/9).length,0);
  assert.equal(feed(swap,16/9,.45).length,1);
  assert.equal(feed([.39,.41,.43,.45,.47,.49,.51,.53,.55,.57],16/9).length,1);
  assert.equal(feed([.39,.41,.43,null,.47,.49,.51,.53,.55,.57],16/9).length,1);
});
