// Anonymous, in-memory track labels. Only aggregate measurements leave the cache.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {personTracks} from '../packages/core/src/person-tracks';
import type {Box} from './windows/models';

const root='.relay-cache/site28/pp/';
type Frame={nano:Box[];support:Box[];m:Box[];mSupport:Box[]};
for(const scene of ['pp169','pp170','pp173']){
  const frames:Frame[]=JSON.parse(readFileSync(root+scene+'.frames','utf8'));
  const count=JSON.parse(readFileSync(root+scene+'.json','utf8')).indices.length;
  assert.equal(frames.length,count);
  for(const name of ['nano','m'] as const){
    const base=personTracks(),enhanced=personTracks();
    const rows=frames.map((frame,index)=>{
      const support=name==='nano'?frame.support:frame.mSupport;
      assert.ok(Array.isArray(support));
      const original=base.update(frame[name],[],index*200,name);
      const next=enhanced.update(frame[name],support,index*200,name);
      assert.equal(original.length,frame[name].length);
      assert.deepEqual(next.slice(0,original.length),original);
      assert.ok(next.length<=12);
      assert.equal(new Set(next.map(b=>b.track)).size,next.length);
      return next;
    });
    writeFileSync(root+scene+'-'+name+'.tracks',JSON.stringify(rows));
  }
}
