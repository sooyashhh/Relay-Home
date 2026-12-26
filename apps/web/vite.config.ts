import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

// Freeze only this build's public resident shell. Requests for APIs and the examiner always go to the server.
export default defineConfig({
  plugins: [
    {
      name: 'resident-offline',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = [
          '/',
          ...Object.keys(bundle)
            .filter((name) => name.startsWith('assets/'))
            .map((n) => '/' + n),
        ];
        const hash = createHash('sha256')
          .update(JSON.stringify(files))
          .digest('hex')
          .slice(0, 16);
        this.emitFile({
          type: 'asset',
          fileName: 'resident-sw.js',
          source: `
const cacheName='relay-resident-${hash}';
const files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(files);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys())if(key.startsWith('relay-resident-')&&key!==cacheName)await caches.delete(key);
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 const url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.search||!files.includes(url.pathname)||req.headers.has('Authorization'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  if(url.pathname==='/') {
   try{return await fetch(req);} catch {return await cache.match('/')||Response.error();}
  }
  return await cache.match(req)||fetch(req);
 })());
});
`,
        });
      },
    },
  ],
});
