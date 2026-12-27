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

test('QR challenges bind to a single browser, require approval and allow selective revocation',async()=>{
  const {admin,send,close,restart}=await homeFixture();
  try{
    const issue=async()=>new URL((await (await admin('invite')).json()).link).hash.slice(6);
    const proof='1'.repeat(64);
    const join=(nonce:string)=>send({action:'join',nonce,proof});
    const collect=()=>send({action:'collect',proof});
    const no=await issue();
    assert.equal((await join(no)).status,200);
    await admin('deny');
    assert.equal((await collect()).status,410);
    const nonce=await issue();
    const request=await join(nonce);
    assert.equal(request.cookie,'');
    assert.equal((await collect()).cookie,'');
    const state=await (await admin('status')).json();
    assert.equal(state.link,undefined);
    assert.equal(state.claim.digits,JSON.parse(request.body).digits);
    await admin('approve','examiner','wrong');
    assert.equal((await collect()).cookie,'');
    await admin('approve','examiner',state.claim.id);
    const responses=await Promise.all([collect(),collect()]);
    assert.deepEqual(responses.map(r=>r.status).sort(),[200,410]);
    const grant=responses.find(r=>r.cookie)!.cookie.split(';')[0];
    assert.equal((await join(nonce)).status,410);
    await restart();
    assert.equal((await send({action:'read'},grant)).status,200);
    const {devices}=await (await admin('status')).json();
    assert.equal(devices.length,1);
    assert.equal(devices[0].hash,undefined);
    const {code}=await (await admin('issue')).json();
    const second=(await send({action:'pair',code})).cookie.split(';')[0];
    await admin('forget','examiner',devices[0].id);
    assert.equal((await send({action:'read'},grant)).status,401);
    assert.equal((await send({action:'read'},second)).status,200);
  }finally{await close();}
});
