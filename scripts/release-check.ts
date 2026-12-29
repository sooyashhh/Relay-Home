import {spawn,execFile} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {strict as assert} from 'node:assert';

// Exercise an extracted release with no dependency on developer PATH or home data.
function isolated(){
  const cwd=resolve(process.env.RELAY_EXAM_RELEASE!);
  const system=join(process.env.SystemRoot!,'System32');
  const local=mkdtempSync(resolve('.relay-cache/rc-test-'));
  const env={SystemRoot:process.env.SystemRoot,ComSpec:join(system,'cmd.exe'),Path:system,
    TEMP:local,TMP:local,LOCALAPPDATA:local,USERPROFILE:local};
  return {cwd,env,windowsHide:true};
}

export async function releaseLab(){
  const opts=isolated();
  const child=spawn(opts.env.ComSpec,['/d','/c','Open-Exam-Lab.cmd','--verify'],opts);
  const closed=once(child,'close');
  const lines=createInterface({input:child.stdout});
  const timer=setTimeout(()=>child.stdin.end(),15000);
  try{
    for await(const line of lines){
      if(/^VERIFY http:\/\/127\.0\.0\.1:\d+\/home\/$/.test(line)){
        return {url:line.slice(7),async close(){
          child.stdin.end('quit\r\n');
          assert.equal((await closed)[0],0);
        }};
      }
    }
    throw Error('Extracted offline launcher did not start');
  }finally{clearTimeout(timer);}
}

export async function checkReleaseRecording(video:string,reference:string){
  const opts=isolated();
  const cwd=join(opts.cwd,'Offline');
  const node=join(cwd,'node.exe');
  const resolveModules=`
    const {createRequire}=require('node:module');
    const ort=require.resolve('onnxruntime-node');
    const common=createRequire(ort).resolve('onnxruntime-common');
    console.log(JSON.stringify([ort,common]));
  `;
  const modules=await promisify(execFile)(node,['--no-global-search-paths','-e',resolveModules],{...opts,cwd});
  const paths:string[]=JSON.parse(modules.stdout);
  for(const [i,name] of ['onnxruntime-node','onnxruntime-common'].entries()){
    assert(paths[i].startsWith(join(cwd,'node_modules',name,'/')),'External dependency '+name);
  }
  const {stdout}=await promisify(execFile)(node,['hall.cjs',video,'--portable'],
    {...opts,cwd,timeout:60000});
  const file=stdout.match(/recorded-\d+\.relay\.json/)?.[0];
  assert(file);
  const actual=join(opts.env.LOCALAPPDATA,'Relay Home','Recorded reviews',file);
  assert(readFileSync(actual).equals(readFileSync(reference)),'Portable observations differ from source');
  console.log('PASS portable CPU analysis matches source byte for byte');
}
