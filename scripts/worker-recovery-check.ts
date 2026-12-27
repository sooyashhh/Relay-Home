// Terminate only our disposable child on GPU sample requests. Recovered
// replies must come from the real CPU graph, never a replacement detector.
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {localVision} from './windows/vision';

async function run(){
  mkdirSync('.relay-cache',{recursive:true});
  const dir=mkdtempSync(resolve('.relay-cache/worker-recovery-'));
  const worker=join(dir,'crash.cjs');
  process.env.RELAY_HOME_DATA=dir;
  process.env.RELAY_PERSON_PROVIDER='dml:0';
  process.env.RELAY_DIRECTIONAL_MODELS=dir;
  await build({entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',
    target:'node22',format:'cjs',external:['onnxruntime-node'],outfile:join(dir,'real.cjs')});
  writeFileSync(worker,[
    "require('./real.cjs');",
    "process.prependListener('message', input=>{",
    "  if(input.action!=='sample'||process.env.RELAY_PERSON_PROVIDER!=='dml:0')return;",
    "  require('node:fs').appendFileSync(require('node:path').join(__dirname,'crashes'),'x');",
    "  process.exit(87);",
    "});",
  ].join('\n'));
  const pixels=execFileSync('ffmpeg',['-nostdin','-v','error','-i','.relay-cache/rtsp27/person.png',
    '-vf','scale=416:416:force_original_aspect_ratio=decrease,pad=416:416:0:0:color=0x727272',
    '-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{windowsHide:true});
  assert.equal(pixels.length,416*416*4);
  const request={action:'sample',mode:'people',session:'recovery-test',directional:true,raw:pixels.toString('base64')} as const;
  const engine=localVision(worker);
  try{
    for(let i=0;i<2;i++){
      const lost=await engine.inspect(request);
      assert.equal(lost.signal,'visionLost');
      assert.equal(lost.bodies,undefined);
    }
    for(let i=0;i<2;i++){
      const reply=await engine.inspect(request);
      assert.equal(reply.personBackend,'cpu');
      assert.ok(reply.bodies?.some(p=>p.score>.7));
      assert.equal(reply.directionalBodies,undefined);
      engine.close();
    }
    assert.equal(readFileSync(join(dir,'crashes'),'utf8'),'xx');
    assert.equal(process.env.RELAY_PERSON_PROVIDER,'dml:0');
    assert.equal(process.env.RELAY_DIRECTIONAL_MODELS,dir);
    console.log('PASS two unexpected child exits, unavailable frames, real Nano CPU detection across two forks, parent unchanged');
  }finally{engine.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
