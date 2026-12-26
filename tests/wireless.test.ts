import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {request} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {testService} from '../scripts/test-service';
import {localIP,wireless} from '../scripts/windows/wireless';

test('Wi-Fi binds only to private IPv4 addresses',()=>{
  for(const ip of ['0.0.0.0','198.51.100.6','172.32.0.1','192.168.999.1','::1','localhost'])assert.equal(localIP(ip),false);
  for(const ip of ['10.0.2.2','192.168.0.44','172.31.0.1'])assert.equal(localIP(ip),true);
});
test('Wi-Fi single-use pairing, event scope, camera consent, disarm, restart and revocation',async()=>{
  const host=await testService();
  const dir=await mkdtemp(resolve('.relay-cache/guard-test-'));
  const start=()=>wireless(dir,'127.0.0.1',host.radio,0);
  let hub=await start();
  try{
    const cert=JSON.parse(await readFile(join(dir,'wifi-identity.json'),'utf8')).cert;
    const ca=new X509Certificate(Buffer.from(cert,'base64'));
    const post=(path:string,data:object,token='',origin=false)=>
      new Promise<{status:number;body:Record<string,string>}>((ok,fail)=>{
        const r=request({host:'127.0.0.1',port:hub.port,path:'/'+path,method:'POST',
          ca:ca.toString(),checkServerIdentity:(_,peer)=>peer.fingerprint256===ca.fingerprint256?undefined:Error('Unexpected certificate'),
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...(origin?{Origin:'https://example.org'}:{})}},
          res=>{
            let data='';
            res.on('data',chunk=>{data+=chunk;});
            res.on('end',()=>ok({status:res.statusCode!,body:JSON.parse(data)}));
          });
        r.on('error',fail);
        r.end(JSON.stringify(data));
      });
    let info=hub.issue();
    for(let i=0;i<5;i++)assert.equal((await post('pair',{code:'000000'})).status,401);
    assert.equal((await post('pair',{code:info.code})).status,401);
    info=hub.issue();
    assert.equal((await post('pair',{code:info.code},'',true)).status,403);
    const {token}= (await post('pair',{code:info.code})).body;
    assert.ok(token);
    assert.equal((await post('pair',{code:info.code})).status,401);
    assert.equal((await post('status',{})).status,401);
    assert.equal(hub.health().online,false);
    await assert.rejects(hub.night(true));
    assert.throws(()=>hub.testAlert());
    await post('status',{checks:true},token);
    await hub.night(true);
    hub.testAlert();
    const challenge=(await post('status',{checks:true},token)).body.check;
    assert.match(challenge,/^[a-f0-9]{32}$/);
    assert.equal((await post('status',{checks:true,receipt:challenge})).status,401);
    assert.equal(hub.health().night?.polls,1);
    assert.equal(hub.health().test,'waiting');
    await post('status',{checks:true,receipt:'incorrect'},token);
    assert.equal(hub.health().test,'waiting');
    assert.equal((await post('status',{checks:true,receipt:challenge},token)).body.check,undefined);
    assert.equal(hub.health().test,'confirmed');
    assert.equal(hub.health().night?.polls,3);
    assert.deepEqual(host.radio.read().events,[]);
    assert.equal((await post('api/snapshot',{},token)).status,404);
    assert.equal((await post('arm',{mode:'item',pin:'612345',code:'000000'},token)).status,400);
    const pair=await fetch(host.url+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({role:'examiner',code:host.code('examiner')})});
    const link=await fetch(host.url+'/api/watch/link',{method:'POST',headers:{Authorization:'Bearer '+(await pair.json()).token}});
    const pin='612345';
    const armed=await post('arm',{mode:'item',pin,code:(await link.json()).code},token);
    assert.equal(armed.status,200);
    const {id,token:sensor}=armed.body;
    const pulse={action:'pulse',signal:'changed',percent:58,id};
    assert.equal((await post('camera',pulse,token)).status,401);
    assert.equal((await post('camera',{...pulse,frame:'pixels'},sensor)).status,400);
    assert.equal((await post('camera',pulse,sensor)).status,200);
    const status=(await post('status',{},token)).body;
    assert.deepEqual(status.events,[{id,kind:'changed',source:'phone'}]);
    assert.equal((await post('camera',{action:'disarm',id,pin:'000000'},sensor)).status,400);
    assert.equal((await post('camera',{action:'disarm',id,pin},sensor)).status,200);
    assert.equal(host.radio.read().id,null);
    const gate=await host.radio.desktop({action:'arm',pin,mode:'motion',directional:true,input:'rtsp'});
    const sample={action:'pulse',id:gate.id,percent:0};
    await host.radio.desktop({...sample,signal:'personSeen'});
    const crossing={trackId:1,ordinal:1,confidence:.9};
    await host.radio.desktop({...sample,signal:'intrusion',crossing});
    await host.radio.desktop({...sample,signal:'intrusion',crossing});
    const alerts=(await post('status',{},token)).body.events as unknown as {kind:string;eventId:string}[];
    assert.deepEqual(alerts.map(e=>e.kind),['changed','intrusion']);
    assert.equal(alerts[1].eventId,host.radio.read().events[0].observation?.eventId);
    const report={eventReceipts:true,receivedEvents:[alerts[1].eventId]};
    assert.equal((await post('status',report,token)).status,200);
    assert.equal((await post('status',report,token)).status,200);
    const [entry]=await host.radio.incidents();
    assert.equal(entry.deliveryAttempts.length,1);
    assert.equal(entry.deliveryAttempts[0].channel,'android');
    assert.equal(entry.deliveryAttempts[0].result,'received');
    assert.equal(entry.acknowledgedAt,null);
    await host.radio.desktop({action:'disarm',id:gate.id,pin});
    await hub.close();hub=await start();
    assert.equal(hub.health().night?.state,'interrupted');
    assert.equal(hub.health().test,'idle');
    assert.equal((await post('status',{},token)).status,200);
    await hub.close(true);hub=await start();
    assert.equal((await post('status',{},token)).status,401);
  }finally{await hub.close(true);await host.close();}
});
