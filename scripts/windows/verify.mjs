import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';

const phone=process.argv.includes('--phone');
const academic=process.argv.includes('--academic');
const audit=process.argv.includes('--audit');
if(audit&&!academic)throw Error('Use --phone --academic --audit for the corrected edition');
if(academic&&!phone)throw Error('Use --phone --academic to check the complete candidate');
const review=process.argv.includes('--cctv-review');
if(review&&!academic)throw Error('Use --phone --academic --cctv-review');
const full=process.argv.includes('--full-frame');
if(full&&!academic)throw Error('Use --phone --academic --full-frame');
const cache=review?'.relay-cache/cctv-review':full?'.relay-cache/full-frame':audit?'.relay-cache/academic-audit':academic?'.relay-cache/academic-rc':'.relay-cache/one-click';
const app = academic?resolve(cache,'Relay Home Academic RC.exe'):phone?resolve('.relay-cache/one-click/Relay Home Phone.exe'):
  process.argv.includes('--lan')?resolve('.relay-cache/one-click/Relay Home WiFi.exe'):
  process.argv.includes('--session3')?resolve('.relay-cache/one-click/Relay Home Session 3.exe'):
  process.argv.includes('--preview')?resolve('.relay-cache/one-click/Relay Home Preview.exe'):
  process.argv.includes('--session2')?resolve('.relay-cache/one-click/Relay Home Session 2.exe'):
  process.argv.includes('--candidate')?resolve('.relay-cache/one-click/Relay Home candidate.exe'):resolve('deliverables/Relay Home 1.14.exe');
const dir = await mkdtemp(join(tmpdir(),'Relay Home check '));
const exe = join(dir,'Relay Home.exe');
const data = join(dir,'check data');
await copyFile(app,exe);
const hash = createHash('sha256').update(await readFile(exe)).digest('hex');
assert.equal(hash,(await readFile(app+'.sha256','utf8')).trim());
console.log('Testing only the EXE in',dir);
const env = {...process.env};
for (const name in env) {
  if (/^(path|node_path|node_options)$/i.test(name)) delete env[name];
}
env.Path = join(process.env.WINDIR,'System32');
const log = () => readFile(join(data,'launcher.log'),'utf8');
const started = Date.now();
const busy = createServer();
try {
  busy.listen(4317,'127.0.0.1');
  await once(busy,'listening');
} catch (error) {
  if (error.code!=='EADDRINUSE') throw error;
}
try {
  for (const edge of [false, true]) {
    const child = spawn(exe,['--check',...(edge?['--edge']:[])],{env,cwd:dir,windowsHide:true});
    const [code] = await once(child,'exit');
    const lines = await log();
    console.log(lines.trim().split(/\r?\n/).slice(-9).join('\n'));
    assert.equal(code,0);
    if(review)assert.equal((lines.match(/PASS recorded CCTV intake/g)??[]).length,edge?2:1);
    if(phone)assert.equal((lines.match(/PASS authorized phone camera/g)??[]).length,edge?2:1);
    if(phone||process.argv.includes('--lan')){
      assert.equal((lines.match(/PASS bundled decoder/g)??[]).length,edge?2:1);
      assert.equal((lines.match(/PASS local HTTPS setup/g)??[]).length,edge?2:1);
    }
    if(phone||process.argv.includes('--lan')||process.argv.includes('--session3')||process.argv.includes('--session2')||process.argv.includes('--preview'))assert.equal((lines.match(/PASS homeowner PWA/g)??[]).length,edge?2:1);
    assert.equal((lines.match(/PASS paired/g)??[]).length,edge?2:1);
    assert.equal((lines.match(/PASS security home/g)??[]).length,edge?2:1);
    assert.equal((lines.match(/PASS saved incident replay/g)??[]).length,edge?2:1);
    assert.match(lines,edge?/BROWSER msedge/:/BROWSER chrome/);
    const mongoLog = await readFile(join(data,'mongo.log'),'utf8');
    assert.match(mongoLog,/mongod shutdown complete/);
    assert.match(mongoLog,/Node\.js v22\./);
    assert.equal((await stat(join(data,'database','mongod.lock'))).size,0);
    if(edge) {
      assert.match(lines,/Using prepared runtime/);
      assert.match(lines,/RESTORED /);
    }
  }
  await mkdir(cache,{recursive:true});
  if(phone)await copyFile(join(data,'phone-preview.png'),join(cache,'phone-preview.png'));
  await copyFile(join(data,'check.png'),join(cache,'check.png'));
  for(const theme of ['light','dark'])for(const width of [1366,390]){
    const name='home-'+theme+'-'+width+'.png';
    await copyFile(join(data,name),join(cache,name));
  }
  const startup=spawn(exe,['--check','--auto'],{env,cwd:dir,windowsHide:true});
  const [startupCode]=await once(startup,'exit');
  const startupLog=await log();
  console.log(startupLog.trim().split(/\r?\n/).slice(-6).join('\n'));
  assert.equal(startupCode,0);
  assert.match(startupLog,/Tray ready/);
  assert.match(startupLog,/PASS automatic startup/);
  assert.equal((await stat(join(data,'database','mongod.lock'))).size,0);
  console.log('PASS | fresh and repeat, busy port, bundled Node and MongoDB, both browsers, persistence and shutdown',Date.now()-started,'ms');
} finally {
  if (busy.listening) busy.close();
}
