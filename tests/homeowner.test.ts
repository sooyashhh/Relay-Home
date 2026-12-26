import test from 'node:test';
import assert from 'node:assert/strict';
import {homeFixture} from '../scripts/home-fixture';
import {powerMonitor} from '../packages/core/src/home';

test('trusted HTTPS, scoped pairing, SOS, separate receipts, PIN and immediate revocation',async()=>{
  const {host,admin,send,close}=await homeFixture();
  try{
    assert.equal((await admin('issue','viewer')).status,403);
    const {code}=await (await admin('issue')).json();
    const pair=await send({action:'pair',code});
    assert.equal(pair.status,200);
    assert.match(pair.cookie,/Secure/);assert.match(pair.cookie,/HttpOnly/);assert.match(pair.cookie,/SameSite=Strict/);
    assert.equal((await send({action:'pair',code})).status,401);
    const cookie=pair.cookie.split(';')[0];
    const api=(body:object)=>send(body,cookie);
    assert.equal((await send({action:'read'})).status,401);
    assert.equal((await send({action:'read'},cookie,'https://elsewhere.example')).status,403);
    assert.equal((await send({},cookie,undefined,'/api/watch')).status,404);
    assert.equal((await api({action:'connect',address:'private'})).status,400);
    const alarms:string[]=[];host.radio.home.setAlarm(mode=>{alarms.push(mode);return 'TEST recipient only';});
    for(const mode of ['silent','stop','loud'])assert.equal((await api({action:'sos',mode})).status,200);
    assert.deepEqual(alarms,['silent','stop','loud']);
    const pin='234117';
    const {id}=await host.radio.desktop({action:'arm',mode:'motion',directional:true,pin});
    await host.radio.desktop({action:'pulse',id,percent:0,signal:'intrusion',crossing:{trackId:3,ordinal:1,confidence:.87}});
    const [row]=JSON.parse((await api({action:'read'})).body).incidents;
    assert.equal(row.evidenceRefs,undefined);
    for(const action of ['receipt','ack'])assert.equal((await api({action,id:row.incidentId})).status,200);
    assert.equal(host.radio.read().response?.phase,'acknowledged');
    assert.equal((await api({action:'disarm',id,pin:'000000'})).status,403);
    assert.equal(host.radio.read().id,id);
    assert.equal((await api({action:'disarm',id,pin})).status,200);
    await admin('revoke');assert.equal((await api({action:'read'})).status,401);
  }finally{await close();}
});
test('laptop power debounce, transient rejection, unknown and recovery',()=>{
  const p=powerMonitor();
  p.sample('ac',0);p.sample('ac',3000);p.sample('battery',3500);p.sample('ac',4100);
  assert.equal(p.read().events.length,1);
  p.sample('battery',8000);p.sample('battery',11000);assert.equal(p.read().mode,'battery');
  p.sample('unknown',12000);p.sample('unknown',15000);assert.equal(p.read().mode,'unknown');
  p.sample('ac',16000);p.sample('ac',19000);assert.equal(p.read().mode,'ac');
  assert.equal(p.read().events.length,4);
});
