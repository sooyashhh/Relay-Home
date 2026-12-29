// Expose only the static lab bundle. No directory serving, file uploads,
// real hub routes, account credentials or service worker.
import {createServer} from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {join,extname,resolve} from 'node:path';
import {once} from 'node:events';
import {spawn} from 'node:child_process';

export async function examLab(){
  const folder=resolve('apps/web/dist/home');
  const types:Record<string,string>={'.js':'text/javascript','.css':'text/css','.woff2':'font/woff2',
    '.png':'image/png','.webmanifest':'application/manifest+json'};
  const files=new Map<string,{body:Buffer|string;type:string}>();
  const index=readFileSync(join(folder,'index.html'),'utf8').replace('<head>','<head><meta name="relay-exam-lab" content="offline">');
  files.set('/home/',{body:index,type:'text/html;charset=utf-8'});
  for(const file of ['icon-192.png','icon-512.png','manifest.webmanifest',...readdirSync(join(folder,'assets')).map(f=>'assets/'+f)]){
    const type=types[extname(file)];
    if(type)files.set('/home/'+file,{body:readFileSync(join(folder,file)),type});
  }
  if(!Array.from(files.keys()).some(name=>name.startsWith('/home/assets/Recorded-')))throw Error('Rebuild the current PWA first.');
  let host='';
  const server=createServer((req,res)=>{
    const asset=files.get(req.url??'');
    if(req.headers.host!==host||req.method!=='GET'||!asset){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':asset.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
      'Permissions-Policy':'camera=(),microphone=(),geolocation=()',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src blob:; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}).end(asset.body);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const addr=server.address();
  if(!addr||typeof addr==='string')throw Error('Loopback unavailable.');
  host='127.0.0.1:'+addr.port;
  return {url:'http://'+host+'/home/',close:()=>server.close()};
}

if(process.argv.includes('--open')||process.argv.includes('--verify'))void examLab().then(({url,close})=>{
  if(process.argv.includes('--verify')){
    console.log('VERIFY '+url);
    process.stdin.once('data',()=>{close();process.stdin.pause();});
    process.stdin.once('end',close);
    return;
  }
  const page=url+(process.argv.includes('--recording')?'#recording':'');
  console.log('Relay Home | Offline lab | No dispatch\n'+page+'\nKeep this window open. Press Ctrl+C to finish.');
  spawn('explorer.exe',[page],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Open the local link above.'));
}).catch(()=>{console.error('Offline lab unavailable. Check project dependencies and rebuild.');process.exitCode=1;});
