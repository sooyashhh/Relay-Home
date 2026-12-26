import test from 'node:test';
import assert from 'node:assert/strict';
import {testService} from '../scripts/test-service';
import {io} from 'socket.io-client';
import type {WatchState} from '@relay/core';

test('phone sensor has one watch, no control or history, residents recover active alerts',async()=>{
  const host=await testService();
  try{
    const send=(path:string,data:object,token='')=>fetch(host.url+'/api/'+path,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify(data)});
    const pair=async(role:'viewer'|'examiner')=>(await (await send('pair',{role,code:host.code(role)})).json()).token;
    const viewer=await pair('viewer'),owner=await pair('examiner');
    const arm={action:'arm',mode:'item',pin:'513784'};
    assert.equal((await send('watch/link',{},viewer)).status,403);
    const link=await (await send('watch/link',{},owner)).json();
    const {token}=await (await send('phone/pair',link)).json();
    assert.ok(token);
    assert.equal((await send('phone/pair',link)).status,401);
    assert.equal((await send('watch',arm,token)).status,401);
    assert.equal((await send('phone/watch',arm,viewer)).status,401);
    const {id,source,events}=await (await send('phone/watch',arm,token)).json();
    assert.equal(source,'phone');
    assert.deepEqual(events,[]);
    assert.equal((await send('watch/link',{},owner)).status,409);
    const pulse={id,action:'pulse',signal:'changed',percent:54};
    assert.equal((await send('watch',pulse,owner)).status,403);
    assert.equal((await send('phone/watch',{...pulse,image:'data'},token)).status,400);
    assert.equal((await send('phone/watch',pulse,token)).status,200);
    const client=io(host.url,{auth:{token:viewer},transports:['websocket']});
    try{
      const current=await new Promise<WatchState>((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Missing watch replay')),8000);
        client.once('watch',state=>{clearTimeout(timer);resolve(state);});
      });
      assert.equal(current.alarm,'changed');
      assert.equal(current.id,id);
      assert.deepEqual(current.events,[]);
    }finally{client.close();}
    const off={action:'disarm',id,pin:arm.pin};
    assert.equal((await send('phone/watch',{...off,pin:'000000'},token)).status,403);
    const ended=await (await send('watch',off,owner)).json();
    assert.ok(ended.events.every((e:{source:string})=>e.source==='phone'));
    assert.equal((await send('phone/watch',arm,token)).status,401);
    const next=await (await send('watch',arm,owner)).json();
    assert.equal(next.source,'laptop');
    assert.deepEqual(await (await send('phone/watch',pulse,token)).json(),{id:null,events:[]});
    assert.equal((await send('phone/watch',{...pulse,id:next.id},token)).status,401);
    assert.equal((await send('phone/watch',{...off,id:next.id},token)).status,401);
    await send('watch',{...off,id:next.id},owner);
  }finally{await host.close();}
});
