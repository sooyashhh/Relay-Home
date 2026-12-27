import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {detect} from './windows/models';

// A repeated test input checks the detector's output capacity independently
// from tracking. No footage, face enrollment or generated media is saved.
async function run(){
  const source=execFileSync('ffmpeg',['-loglevel','error','-i','.relay-cache/rtsp27/person.png',
    '-vf','scale=208:208,format=rgba','-frames:v','1','-f','rawvideo','pipe:1'],{windowsHide:true});
  const input=Buffer.alloc(416*416*4);
  for(let y=0;y<416;y++)for(const x of [0,208]){
    const start=(y%208)*208*4;
    source.copy(input,(y*416+x)*4,start,start+208*4);
  }
  const boxes=await detect(input,false);
  const quadrants=new Set(boxes.filter(b=>b.score>=.5).map(b=>Number(b.x>=208)+2*Number(b.y>=208)));
  console.log('Repeated still, real ONNX CPU boxes',boxes.length,'quadrants',quadrants.size,boxes.map(b=>b.score.toFixed(3)));
  assert.equal(quadrants.size,4);
}
run().catch(e=>{console.error(e);process.exitCode=1;});
