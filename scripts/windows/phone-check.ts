import {request} from 'node:https';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {X509Certificate} from 'node:crypto';
import type {Page} from 'playwright-core';
import type {localSession} from '../demo-session';

// Called only in isolated --check with a loopback-only listener and scratch database.
export async function checkPhone(host:Awaited<ReturnType<typeof localSession>>,examiner:Page,dir:string){
  const pair=await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({role:'examiner',code:host.code('examiner')})});
  const auth=(await pair.json()).token;
  async function admin(action:string,id?:string){
    const response=await fetch(host.url+'/api/home-devices',{method:'POST',headers:{
      Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify({action,id})});
    if(!response.ok)throw Error('Local setup check failed');
    return response.json();
  }
  const info=await admin('invite');
  const url=new URL(info.link);
  if(url.hostname!=='127.0.0.1'||url.protocol!=='https:')throw Error('Use a loopback test hub');
  const ca=new X509Certificate(await readFile(info.lan.active.file)).toString();
  let cookie='';
  function send(value:object,stream=''){
    return new Promise<string>((ok,fail)=>{
      const req=request(url.origin+'/home/'+(stream?'frame':'api'),{ca,method:'POST',headers:{
        Origin:url.origin,Cookie:cookie,'X-Relay-Home':'1','Content-Type':stream?'application/octet-stream':'application/json',
        'X-Relay-Stream':stream,'X-Relay-Seq':'1','X-Relay-Width':'416','X-Relay-Height':'234'}},res=>{
        cookie=res.headers['set-cookie']?.[0].split(';')[0]??cookie;
        let body='';res.on('data',c=>body+=c);
        res.on('end',()=>res.statusCode===200||res.statusCode===204?ok(body):fail(Error('Phone check request rejected')));
      });
      req.on('error',fail);
      req.end(Buffer.isBuffer(value)?value:JSON.stringify(value));
    });
  }
  const proof='a'.repeat(64);
  await send({action:'join',proof,nonce:url.hash.slice(6)});
  await admin('approve',(await admin('status')).claim.id);
  await send({action:'collect',proof});
  const {stream}=JSON.parse(await send({action:'phoneStart'}));
  await examiner.getByRole('heading',{name:'Phone preview'}).waitFor({timeout:9000});
  const pixels=Buffer.alloc(416*234*4,185);
  for(let i=0;i<pixels.length;i+=4)if((i/4)%416<145)pixels.fill(70,i,i+3);
  await send(pixels,stream);
  const picture=examiner.getByAltText('Phone camera preview');
  await picture.waitFor({timeout:6000});
  if(await picture.evaluate((el:HTMLImageElement)=>el.decode().then(()=>el.naturalWidth))!==416)throw Error('Camera image size changed');
  await examiner.locator('.sharing-preview').screenshot({path:join(dir,'phone-preview.png')});
  await send({action:'phoneStop',stream});
  await examiner.getByRole('heading',{name:'Camera off'}).waitFor({timeout:8000});
  console.log('PASS authorized phone camera to laptop preview');
}
