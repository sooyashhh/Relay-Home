import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {recorder,readDiscovery} from '../scripts/windows/recorder';
import {recorderFixture} from '../scripts/recorder-fixture';

test('recorder discovery ignores unrelated replies, malformed endpoints and external hosts',()=>{
  const packet=(host:string)=>'<Envelope><RelatesTo>abc</RelatesTo><ProbeMatch><XAddrs>http://'+host+'/device</XAddrs></ProbeMatch></Envelope>';
  const ip='192.168.1.10';
  assert.equal(readDiscovery(packet(ip),ip,'def').length,0);
  assert.equal(readDiscovery(packet(ip),ip,'abc').length,1);
  for(const host of ['192.168.1.11','user@'+ip,'example.invalid','127.0.0.1'])
    assert.equal(readDiscovery(packet(host),ip,'abc').length,0);
  assert.throws(()=>readDiscovery('<!DOCTYPE r><r/>',ip,'abc'));
});
test('loopback discovery, rejected login and no stream redirect to a different host',async()=>{
  const r=await recorderFixture('rtsp://192.168.2.2/other');
  const setup=recorder(await mkdtemp(join(tmpdir(),'relay-camera-')),r.port);
  try{
    assert.equal((await setup.find('127.0.0.1')).units.length,1);
    await assert.rejects(setup.login(0,'test-viewer','wrong'));
    await setup.login(0,'test-viewer',r.password);
    await assert.rejects(setup.select(1),/mismatch/);
    await assert.rejects(setup.select(1),/Expired/);
  }finally{setup.clear();r.close();}
});
