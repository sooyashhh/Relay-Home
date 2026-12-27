// Isolated trusted-host setup. No LAN traffic and no OS trust-store change.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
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
    const issue=()=>execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1',
      '-addext','subjectAltName=IP:127.0.0.1','-keyout',config.key,'-out',config.cert],{windowsHide:true,stdio:'ignore'});
    issue();
    const wrong=managedPhone(home,0,{...config,domain:'wrong.invalid'})!;
    await assert.rejects(wrong.restore(),/certificate name/);
    await wrong.close();
    const a=link.restore(),b=link.restore();
    assert.equal(a,b);
    await Promise.all([a,b]);
    const origin=link.origin;
    assert.ok(origin);
    const ca=()=>readFileSync(config.cert);
    let cookie='';
    const check=(trust:Buffer|undefined,data:object={action:'read'})=>new Promise<number>((ok,fail)=>{
      const req=request(origin+'/home/api',{method:'POST',agent:false,
        ca:trust,
        headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json','X-Relay-Home':'1'}},res=>{
        if(res.headers['set-cookie'])cookie=res.headers['set-cookie'][0].split(';')[0];
        res.resume();ok(res.statusCode!);
      });
      req.on('error',fail);req.end(JSON.stringify(data));
    });
    const token=(await (await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({role:'examiner',code:host.code('examiner')})})).json()).token;
    async function admin(action:string,id?:string){
      const reply=await fetch(host.url+'/api/home-devices',{method:'POST',headers:{'Content-Type':'application/json',
        Authorization:'Bearer '+token},body:JSON.stringify({action,id})});
      assert.equal(reply.status,200);
      return reply.json();
    }
    await assert.rejects(check(undefined));
    assert.equal(await check(ca()),401);
    const nonce=(await admin('invite')).link.split('=')[1],proof=randomBytes(32).toString('hex');
    await link.restore();
    assert.equal(await check(ca(),{action:'join',nonce,proof}),200);
    await admin('approve',(await admin('status')).claim.id);
    assert.equal(await check(ca(),{action:'collect',proof}),200);
    assert.ok(cookie);
    const old=ca(),oldKey=readFileSync(config.key);
    const pending=(await admin('invite')).link.split('=')[1];
    issue();
    await link.restore();
    assert.equal(link.origin,origin);
    await assert.rejects(check(old));
    assert.equal(await check(ca(),{action:'join',nonce:pending,proof}),410);
    assert.equal(await check(ca()),200);
    const replacement=readFileSync(config.key);
    writeFileSync(config.key,oldKey);
    await assert.rejects(link.restore());
    assert.equal(link.origin,undefined);
    assert.equal((await admin('status')).url,null);
    await assert.rejects(check(ca()));
    writeFileSync(config.key,replacement);
    await link.restore();
    assert.equal(link.origin,origin);
    assert.equal(await check(ca()),200);
    await admin('forget',(await admin('status')).devices[0].id);
    assert.equal(await check(ca()),401);
    await link.close();
    await link.restore();
    assert.equal(link.origin,undefined);
    await assert.rejects(check(ca()));
    console.log('PASS delayed certificate, wrong host, renewal, invalid key outage, grant recovery, revocation and shutdown');
  }finally{await link.close();await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
