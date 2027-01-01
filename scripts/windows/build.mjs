// Build on the project Windows x64 PC using the already installed, pinned tools.
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

if (process.platform!=='win32'||process.arch!=='x64') throw Error('Use Windows x64');
const academic=process.argv.includes('--academic');
const audit=process.argv.includes('--audit');
if(audit&&!academic)throw Error('Use --phone --academic --audit for the corrected edition');
if(academic&&!process.argv.includes('--phone'))throw Error('Use --phone --academic for the academic candidate');
const review=process.argv.includes('--cctv-review');
if(review&&!academic)throw Error('Use --phone --academic --cctv-review');
const full=process.argv.includes('--full-frame');
if(full&&!academic)throw Error('Use --phone --academic --full-frame');
const cache = resolve(review?'.relay-cache/cctv-review':full?'.relay-cache/full-frame':audit?'.relay-cache/academic-audit':academic?'.relay-cache/academic-rc':'.relay-cache/one-click');
mkdirSync(cache,{recursive:true});
if(academic){
  // Stage separately from sealed editions, reusing the previously verified inputs.
  for(const name of ['ffmpeg-lan.zip','node-'+process.version+'-license.txt']){
    const original=resolve('.relay-cache/one-click',name);
    if(existsSync(original)&&!existsSync(join(cache,name)))copyFileSync(original,join(cache,name));
  }
  await build({entryPoints:['scripts/exam-lab.ts'],bundle:true,platform:'node',target:'node22',
    format:'cjs',outfile:join(cache,'lab.cjs')});
  await build({entryPoints:['scripts/hall-review.ts'],bundle:true,platform:'node',target:'node22',
    external:['onnxruntime-node'],format:'cjs',outfile:join(cache,'hall.cjs')});
}
const out = academic?join(cache,'Relay Home Academic RC.exe'):process.argv.includes('--phone')?join(cache,'Relay Home Phone.exe'):
  process.argv.includes('--lan')?join(cache,'Relay Home WiFi.exe'):
  process.argv.includes('--session3')?join(cache,'Relay Home Session 3.exe'):
  process.argv.includes('--preview')?join(cache,'Relay Home Preview.exe'):
  process.argv.includes('--session2')?join(cache,'Relay Home Session 2.exe'):
  process.argv.includes('--candidate')?join(cache,'Relay Home candidate.exe'):resolve('deliverables/Relay Home 1.14.exe');
await build({
  entryPoints:['scripts/windows/vision-worker.ts'],bundle:true,platform:'node',
  target:'node22',format:'cjs',external:['onnxruntime-node'],outfile:join(cache,'vision.cjs'),
});
const bundled = await build({
  entryPoints:['scripts/windows/runtime.ts'], bundle:true, platform:'node',
  target:'node22',format:'cjs',external:['playwright-core'],
  outfile:join(cache,'demo.cjs'),metafile:true,
});
const licenses = new Set();
for (const file of Object.keys(bundled.metafile.inputs)) {
  const match = file.replaceAll('\\','/').match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (match) licenses.add(match[1]);
}
for (const name of ['qrcode-generator','jsqr','react','react-dom','scheduler','three','socket.io-client','engine.io-client','socket.io-parser','engine.io-parser','@socket.io/component-emitter'])
  licenses.add('node_modules/'+name);
let notices = '';
for (const dir of Array.from(licenses).sort()) {
  const files = readdirSync(dir).filter(name=>/^(licen[sc]e|notice|copyright)(\.|$)/i.test(name));
  const info = JSON.parse(readFileSync(join(dir,'package.json'),'utf8'));
  notices += '\n'+info.name+' '+info.version+' ('+(info.license??'see package')+')\n';
  for (const file of files) notices+=readFileSync(join(dir,file),'utf8')+'\n';
}
notices+='\n'+readFileSync('THIRD_PARTY_NOTICES.md','utf8');
writeFileSync(join(cache,'notices.txt'),notices);
const node = process.env.npm_node_execpath || process.execPath;
const version = execFileSync(node,['--version'],{encoding:'utf8'}).trim();
if (!version.startsWith('v22.')) throw Error('Build using Node.js 22, got '+version);
const license=join(cache,'node-'+version+'-license.txt');
if (!existsSync(license)) {
  const response=await fetch('https://raw.githubusercontent.com/nodejs/node/'+version+'/LICENSE');
  if (!response.ok) throw Error('Node license download failed');
  writeFileSync(license,await response.text());
}
const mongo=process.env.RELAY_MONGO_HOME||join(process.env.ProgramFiles,'MongoDB','Server','8.2');
const zip=join(cache,'payload.zip');
execFileSync('python',['scripts/windows/package.py',zip,node,license,mongo],{stdio:'inherit'});
const digest=createHash('sha256').update(readFileSync(zip)).digest('hex');
if (process.argv.includes('--payload-only')) process.exit(0);
const compiler=join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
const icon=join(cache,'relay.ico');
execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','scripts/windows/icon.ps1',icon],{stdio:'inherit'});
const staged=join(cache,'Relay Home.exe');
execFileSync(compiler,['/nologo','/target:winexe','/platform:x64','/optimize+',
  '/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll',
  '/win32icon:'+icon,'/resource:'+zip+',payload','/out:'+staged,resolve('scripts/windows/Launcher.cs')],{stdio:'inherit'});
const bytes=readFileSync(staged);
writeFileSync(out,bytes);
const sha=createHash('sha256').update(bytes).digest('hex');
writeFileSync(out+'.sha256',sha+'\n');
console.log('Packaged',out,bytes.length,'bytes, SHA256',sha,'payload',digest);
