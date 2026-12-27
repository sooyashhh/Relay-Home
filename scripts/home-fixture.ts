import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {request} from 'node:https';
import {testService} from './test-service';
import {startHomeListener} from './windows/home-listener';

export async function homeFixture(){
  const dir=mkdtempSync(resolve('.relay-cache/home-test-'));
  const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1',
    '-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{windowsHide:true,stdio:'ignore'});
  const tls={key:readFileSync(key),cert:readFileSync(cert)};
  const host=await testService(1000,0,undefined,undefined,'replay');
  let listener=await startHomeListener(host.radio.home,'127.0.0.1','127.0.0.1',0,tls);
  if(!listener)throw Error('Listener unavailable');
  const {origin}=listener;
  async function admin(action:string,role:'examiner'|'viewer'='examiner',id?:string){
    const pair=await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({role,code:host.code(role)})});
    return fetch(host.url+'/api/home-devices',{method:'POST',headers:{'Content-Type':'application/json',
      Authorization:'Bearer '+(await pair.json()).token},body:JSON.stringify({action,id})});
  }
  const send=(data:object,cookie='',site=origin,path='/home/api')=>new Promise<{status:number;cookie:string;body:string}>((ok,fail)=>{
    const req=request(origin+path,{method:'POST',ca:tls.cert,headers:{Origin:site,Cookie:cookie,
      'X-Relay-Home':'1','Content-Type':'application/json'}},res=>{
      let body='';res.on('data',chunk=>body+=chunk);res.on('end',()=>ok({status:res.statusCode!,
        cookie:res.headers['set-cookie']?.[0]??'',body}));
    });
    req.on('error',fail);req.end(JSON.stringify(data));
  });
  return {host,origin,admin,send,cert:tls.cert,async restart(){
    await listener?.close();await host.restart();
    listener=await startHomeListener(host.radio.home,'127.0.0.1','127.0.0.1',Number(new URL(origin).port),tls);
    if(!listener||listener.origin!==origin)throw Error('Restart lost its origin');
  },async close(){await listener?.close();await host.close();}};
}
