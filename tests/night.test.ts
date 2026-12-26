import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { beginNight,observeNight,eightHours,nightReport } from '../scripts/windows/night-check';

test('A continuous eight hour sequence needs authenticated samples through the end',()=>{
  const n=beginNight(100);
  for(let i=3000;i<eightHours;i+=3000)observeNight(n,i+100);
  assert.equal(n.state,'running');
  observeNight(n,eightHours+100);
  assert.equal(n.state,'complete');
  assert.equal(n.maxGapMs,3000);
  assert.equal(n.polls,9600);
  const missed=beginNight(100);
  observeNight(missed,eightHours+100);
  assert.equal(missed.state,'interrupted');
  assert.equal(missed.gaps,1);
  const reversed=beginNight(100);
  observeNight(reversed,50);
  assert.equal(reversed.state,'interrupted');
});
test('Unfinished report is interrupted on startup, never silently resumed',async()=>{
  const dir=await mkdtemp(resolve('.relay-cache/night-'));
  const first=await nightReport(dir);
  await first.start();
  assert.throws(()=>first.start());
  const restarted=await nightReport(dir);
  assert.equal(restarted.snapshot().night?.state,'interrupted');
  await restarted.start();restarted.poll();await restarted.finish('stopped');
  const saved=JSON.parse(await readFile(join(dir,'night-check.json'),'utf8'));
  assert.equal(saved.state,'stopped');
  assert.equal(saved.polls,1);
  assert.deepEqual(Object.keys(saved).sort(),['gaps','last','maxGapMs','polls','start','state']);
});
