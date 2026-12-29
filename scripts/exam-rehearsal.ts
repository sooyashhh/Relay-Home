// Development only. Check every cue against the published run sheet.
// The clock includes presentation time, not source analysis or build time.
import {chromium,expect} from '@playwright/test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {examLab} from './exam-lab';
import {checkReceipts,comparisons,evaluate} from './alert-checks';

async function run(){
  const timed=process.argv.includes('--timed');
  const guide=readFileSync('deliverables/report/examiner-10-min.md','utf8');
  const cues=Array.from(guide.matchAll(/^\| (\d\d):(\d\d)–(\d\d):(\d\d) \|/gm),m=>
    ({start:+m[1]*60 + +m[2],end:+m[3]*60 + +m[4]}));
  expect(cues.map(c=>c.start)).toEqual([0,40,130,190,250,300,360,435,520,565]);
  expect(cues.map(c=>c.end)).toEqual([...cues.slice(1).map(c=>c.start),600]);
  const file=resolve('.relay-cache/site28/pp/uid_vid_00063.mp4');
  expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(
    'df92f0e3f5917f80f9cc99db0de0e237897f55d317c9c485b974eb6f9c618ff8');
  const {stdout}=await promisify(execFile)(process.execPath,['--import','tsx','scripts/hall-review.ts',file],{windowsHide:true});
  const report=stdout.match(/recorded-\d+\.relay\.json/)?.[0];
  expect(report).toBeTruthy();
  const server=await examLab();
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1']});
  try{
    const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    p.setDefaultTimeout(10000);
    const errors:string[]=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{
      if(/^(blob:|data:)/.test(r.url()))return;
      if(!r.url().startsWith(server.url)||r.method()!=='GET'||r.url().includes('/api'))errors.push('Unexpected connection');
    });
    const button=(name:string)=>p.getByRole('button',{name,exact:true});
    const click=async(...names:string[])=>{for(const n of names)await button(n).click();};
    const see=async(value:string)=>expect(p.getByText(value,{exact:true}).first()).toBeVisible();
    const state=(value:string)=>expect(p.locator('.exercise-detail [role=status]')).toContainText(value);
    await p.goto(server.url);await see('Offline lab');
    const incident=JSON.parse(readFileSync('evidence/rehearsal20/replay.json','utf8'));
    const receipts=JSON.parse(readFileSync('evidence/rehearsal20/reconnect.json','utf8'));
    const result:{name:string;startMs:number;finishMs:number;deadlineMs:number}[]=[];
    const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
    async function cue(name:string,exercise:()=>Promise<void>){
      const {start,end}=cues[result.length];
      if(timed)await wait(Math.max(0,start*1000-elapsed()));
      const startMs=elapsed();
      await exercise();
      const finishMs=elapsed(),deadlineMs=end*1000;
      result.push({name,startMs,finishMs,deadlineMs});
      expect(finishMs, name).toBeLessThan(deadlineMs);
      expect(errors).toEqual([]);
      console.log(name,finishMs,'ms');
    }
    await cue('Source labels',async()=>{
      await see('Simulation only');await see('Electrical protection');
    });
    await cue('Recorded PP63',async()=>{
      await click('Recording');
      await p.getByLabel('Recording and analysis files').setInputFiles([file,resolve('.relay-cache/hall',report!)]);
      await click('Reveal analysis');await see('4 inward crossings');
      await expect(p.getByText(/Unscored/)).toBeVisible();
      await click('Play');
      await expect.poll(()=>p.locator('video').evaluate(v=>(v as HTMLVideoElement).currentTime)).toBeGreaterThan(1);
      await click('Pause');await p.locator('.event-list button').first().click();
      await expect(p.getByText(/Inward crossing ·/)).toBeVisible();
      await click('−0.2 s');await see('0:01.8 / 0:15.0');
      await click('Clear view');await expect(p.locator('.gate-overlay')).toHaveCount(0);
    });
    await cue('Visitor',async()=>{
      await click('Close recording','3D home','Visitor','Approach door','Ring bell','Approve one visitor','Unlock door','Enter home');
      await state('Approved arrival');await click('Second person follows');await state('Second person entered');
      await click('Back one step');await state('Approved arrival');
      await expect(p.locator('.plan[aria-busy=false] canvas')).toBeVisible();
    });
    await cue('Door',async()=>{
      await click('Door','Approach door','Knock once');await state('One impact');
      await click('Repeat impact');await state('Repeated door impacts');
      await click('Damage latch','Force door open','Cross threshold');await state('Forced entry');
    });
    await cue('Window and contact',async()=>{
      await click('Window','Approach window','Break glass');await state('Glass damage detected');
      await click('Cross window');await state('Window crossing');
      await click('Sensor','Disconnect contact');await state('Window unknown');
      await click('Restore contact');await state('Perimeter closed');
    });
    await cue('Archived drill evidence',async()=>{
      await click('Results','Alert');await see('259 ms');await see('423 ms');
      await click('Try 44');await see('No alert');await click('Missing');await see('No data');
      await click('Restore 56');await see('Device receipts');
      checkReceipts(receipts.records,incident);
      const {recorded,changed}=comparisons(incident,44);
      expect(evaluate(recorded)[0].evidence).toEqual(incident.incidents[0].evidence);
      expect(evaluate(changed)).toHaveLength(0);
    });
    await cue('Power factor',async()=>{
      await click('Electrical lab','Restore normal load');await see('P · 575.0 W');
      await p.getByLabel('Phase lag').press('Home');await see('P · 1150.0 W');await see('Q · 0.0 var');
    });
    await cue('Trip and latch',async()=>{
      await click('Overload','Step 100 ms','Step 100 ms');await see('200 / 300 ms');await see('Closed');
      await click('Restore normal load','Overload','Step 500 ms');await see('Tripped · Overcurrent');
      await expect(button('Reset breaker')).toBeDisabled();
      await click('Restore normal load','Reset breaker','Sag','Step 500 ms');await see('Tripped · Undervoltage');
      await click('Restore normal load','Reset breaker');
    });
    await cue('Bench comparisons',async()=>{
      await click('Results');await see('27% less');await click('See earlier run');await see('19% less');
      await click('Delay');await see('177');await click('See latest run');await see('200');
      await click('Night');await see('+10');await click('See crossings');await see('10 of 20');
    });
    await cue('Combined drill',async()=>{
      await click('Electrical lab','Run entry & overload drill');
      await see('Simulated · Overcurrent trip');await see('Replay · One inward crossing · No dispatch');
    });
    if(timed)while(elapsed()<600000)await wait(600000-elapsed());
    expect(result).toHaveLength(10);expect(errors).toEqual([]);
    const summary={timed,elapsedMs:elapsed(),physical:false,liveDispatch:false,recording:'PP63',result};
    const folder='.relay-cache/exam-check';
    mkdirSync(folder,{recursive:true});
    writeFileSync(folder+'/rehearsal-'+Date.now()+'.json',JSON.stringify(summary,null,2),{flag:'wx'});
    console.log('PASS',timed?'timed':'accelerated',summary.elapsedMs,'ms, 10 cues, archived test receipts only');
  }finally{await browser.close();server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
