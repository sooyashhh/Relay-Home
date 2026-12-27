// Isolated trusted-host setup. No LAN traffic and no OS trust-store change.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {request} from 'node:https';
import assert from 'node:assert/strict';
import {managedPhone} from './windows/home-listener';
import {testService} from './test-service';

async function main(){
  const dir=mkdtempSync(resolve('.relay-cache/managed-check-'));
  const config={ip:'127.0.0.1',domain:'127.0.0.1',key:join(dir,'key.pem'),cert:join(dir,'cert.pem')};
  const host=await testService(1000,0,undefined,undefined,'replay');
  const home=host.radio.home;
  const link=managedPhone(home,0,config)!;
  try{
    await assert.rejects(link.restore(),{code:'ENOENT'});
    assert.equal(link.origin,undefined);
    execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1',
      '-addext','subjectAltName=IP:127.0.0.1','-keyout',config.key,'-out',config.cert],{windowsHide:true,stdio:'ignore'});
    const wrong=managedPhone(home,0,{...config,domain:'wrong.invalid'})!;
    await assert.rejects(wrong.restore(),/certificate name/);
    await wrong.close();
    const a=link.restore(),b=link.restore();
    assert.equal(a,b);
    await Promise.all([a,b]);
    const origin=link.origin;
    assert.ok(origin);
    const check=(trusted:boolean)=>new Promise<number>((ok,fail)=>{
      const req=request(origin+'/home/api',{method:'POST',agent:false,
        ca:trusted?readFileSync(config.cert):undefined,
        headers:{Origin:origin,'Content-Type':'application/json','X-Relay-Home':'1'}},res=>{
        res.resume();ok(res.statusCode!);
      });
      req.on('error',fail);req.end(JSON.stringify({action:'read'}));
    });
    await assert.rejects(check(false));
    assert.equal(await check(true),401);
    await link.close();
    await link.restore();
    assert.equal(link.origin,undefined);
    await assert.rejects(check(true));
    console.log('PASS delayed certificate availability, wrong host rejection, single listener, trust and shutdown');
  }finally{await link.close();await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
