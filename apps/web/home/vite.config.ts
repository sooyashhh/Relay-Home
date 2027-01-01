import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
export default defineConfig({base:'/home/',build:{outDir:'../dist/home',emptyOutDir:true},
  plugins:[{name:'home-shell',enforce:'post',generateBundle(_,bundle){
    const fixed=['assets/Inter-OFL.txt','manifest.webmanifest','icon-192.png','icon-512.png'];
    const files=['',...fixed,...Object.keys(bundle).filter(n=>n.startsWith('assets/'))].map(n=>'/home/'+n);
    const hash=createHash('sha256').update('shell-3').update(JSON.stringify(files)).update(readFileSync(join(__dirname,'index.html')));
    for(const file of fixed)hash.update(readFileSync(join(__dirname,'public',file)));
    this.emitFile({type:'asset',fileName:'sw.js',source:`
const name='relay-home-${hash.digest('hex').slice(0,16)}',files=${JSON.stringify(files)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 await cache.addAll(files.map(url=>new Request(url,{credentials:'omit',cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('relay-home-')&&key!==name)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin||url.search||request.headers.has('Authorization')||!files.includes(url.pathname))return;
 // A previous release can still authenticate while lacking new controls. Prefer
 // the hub's current HTML on navigation. Keep the complete install for offline use.
 if(url.pathname==='/home/'&&request.mode==='navigate'){
   event.respondWith(fetch('/home/',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4000)})
     .catch(async error=>{
       const shell=await (await caches.open(name)).match('/home/');
       if(!shell)throw error;
       return shell;
     }));
   return;
 }
 event.respondWith(caches.open(name).then(cache=>cache.match(url.pathname)).then(hit=>hit||fetch(request)));
});`});
  }}],
});
