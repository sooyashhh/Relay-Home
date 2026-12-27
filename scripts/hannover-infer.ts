import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {proposals,personBoxes} from './windows/models';

async function run(){
  const root=resolve('.relay-cache/icsens')+'/';
  const model=process.argv[2];
  const pins={nano:'c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d',
    tiny:'427cc366d34e27ff7a03e2899b5e3671425c262ea2291f88bb942bc1cc70b0f7'};
  assert.ok(model==='nano'||model==='tiny');
  if(model==='tiny')process.chdir('.relay-cache/detector-check/tiny');
  assert.equal(createHash('sha256').update(readFileSync('apps/vision/person.onnx')).digest('hex'),pins[model]);
  const samples=JSON.parse(readFileSync(root+'frames.json','utf8')) as {seq:number;index:number}[];
  assert.equal(samples.length,40);
  const out=[];
  for(const {seq,index} of samples){
    const raw=readFileSync(root+seq+'-'+index+'.rgba');
    assert.equal(raw.length,416*416*4);
    const {bodies}=personBoxes(await proposals(raw,false));
    out.push({seq,index,boxes:bodies.filter(b=>b.score>=.5)});
  }
  writeFileSync(root+model+'.json',JSON.stringify(out));
}
run().catch(err=>{console.error(err);process.exitCode=1;});
