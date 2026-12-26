import test from 'node:test';
import assert from 'node:assert/strict';
import {channelAddress} from '../scripts/windows/rtsp';
test('manual channels require private IPv4 and cannot inject concat commands or leak a URL in an error',()=>{
  assert.equal(channelAddress('rtsp://192.168.8.10:554/stream/{channel}01',3),'rtsp://192.168.8.10:554/stream/301');
  for(const input of ['file:///media','rtsp://127.0.0.1/a','rtsp://example.org/a','rtsp://10.0.0.2@8.8.8.8/a',
    "rtsp://10.0.0.2/a'","rtsp://10.0.0.2/a\nfile other",'rtsp://10.0.0.2/a\\b']){
    assert.throws(()=>channelAddress(input,1),(e:Error)=>!e.message.includes(input)&&e.message.includes('private IPv4'));
  }
});
