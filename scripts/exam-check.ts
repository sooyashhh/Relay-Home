import {chromium,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {releaseLab} from './release-check';
import {examLab} from './exam-lab';

async function check(){
  const server=await (process.env.RELAY_EXAM_RELEASE?releaseLab():examLab());
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const dir=resolve('.relay-cache/exam-check');
    mkdirSync(dir,{recursive:true});
    const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors:string[]=[];
    const btn=(name:string)=>p.getByRole('button',{name,exact:true});
    const click=(name:string)=>btn(name).click();
    const shot=async(name:string,w=390,h=844)=>{
      await p.setViewportSize({width:w,height:h});
      await p.evaluate(()=>window.scrollTo(0,0));
      await p.waitForTimeout(200);
      await p.screenshot({path:join(dir,name+'.png')});
      expect(await p.evaluate(()=>Array.from(document.querySelectorAll('button,input,.shell,.panel,.columns,.metric,.study'))
        .filter(e=>e.clientWidth&&(e.scrollWidth>e.clientWidth+1||e.matches('button,input')&&e.getBoundingClientRect().height<44))
        .map(e=>e.tagName+' '+e.className+' '+e.textContent?.slice(0,22))),name).toEqual([]);
    };
    p.on('request',r=>{
      if(r.url().startsWith('blob:')||r.url().startsWith('data:'))return;
      if(!r.url().startsWith(server.url)||r.method()!=='GET'||r.url().includes('/api'))errors.push('Unexpected request');
    });
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180));});
    for(const path of ['api','sw.js','../.relay-cache/hall/','../AGENTS.md'])
      expect((await fetch(server.url+path)).status).toBe(404);
    expect((await fetch(server.url,{method:'POST'})).status).toBe(404);
    await p.route('**/*',route=>{
      const url=route.request().url();
      if(url.startsWith(server.url)||/^(blob|data):/.test(url))return route.continue();
      errors.push('Non-lab route blocked');
      return route.abort();
    });
    await p.goto(server.url);
    await expect(p.getByText('Offline lab')).toBeVisible();
    await expect(p.getByText('Q · 995.9 var')).toBeVisible();
    for(const [width,height] of [[320,700],[390,844],[768,1024],[1366,768]])
      await shot('lab-'+width,width,height);
    {
      await expect(p.getByText('4 cycles · 80.0 ms')).toBeVisible();
      await p.getByLabel('Frequency').press('Home');
      await expect(p.getByText('4 cycles · 100.0 ms')).toBeVisible();
      await p.getByLabel('Phase lag').press('End');
      await expect(p.getByText('P · 0.0 W')).toBeVisible();
      await p.getByLabel('Load').press('Home');
      await expect(p.getByText('PF undefined at zero VA')).toBeVisible();
      await click('Restore normal load');
      await click('Overload');await click('Step 100 ms');await click('Step 100 ms');await click('Step 100 ms');
      await expect(p.getByText(/Trip after 300 ms of fault · 100 ms into this step/)).toBeVisible();
      await click('Restore normal load');await click('Reset breaker');
    }
    await p.getByLabel('Phase lag').press('Home');
    await expect(p.getByText('P · 1150.0 W')).toBeVisible();
    await expect(p.getByText('Q · 0.0 var')).toBeVisible();
    await click('Overload');await click('Step 100 ms');await click('Step 100 ms');
    await expect(p.getByText('200 / 300 ms')).toBeVisible();
    await expect(p.getByRole('status')).toHaveText('Closed');
    await click('Restore normal load');
    await expect(p.getByText('0 / 300 ms')).toBeVisible();
    for(const [choice,cause,deadline] of [['Sag','Undervoltage',500],['Swell','Overvoltage',500],['Overload','Overcurrent',300]] as const){
      await click(choice);await click('Step 500 ms');
      await expect(p.getByRole('status')).toHaveText('Tripped · '+cause);
      await expect(btn('Reset breaker')).toBeDisabled();
      await expect(p.getByText('Trip after '+deadline+' ms',{exact:false}).first()).toBeVisible();
      await click('Restore normal load');
      await expect(p.getByRole('status')).toHaveText('Tripped · '+cause);
      await click('Reset breaker');
    }
    await click('Run entry & overload drill');
    await expect(p.getByText('Simulated · Overcurrent trip')).toBeVisible();
    await shot('trip-mobile',390,844);await shot('trip',1366,850);
    await click('Results');
    await click('See earlier run');
    await expect(p.getByText('19% less')).toBeVisible();
    await expect(p.getByText('129.89')).toBeVisible();
    await click('See latest run');
    await expect(p.getByText('27% less')).toBeVisible();
    await expect(p.getByText('117.19')).toBeVisible();
    await shot('cpu-mobile',390,844);await shot('cpu',1366,860);
    await shot('cpu-phone',320,700);
    await click('Night');
    await expect(p.getByText('+10')).toBeVisible();
    await shot('night-desktop',1366,768);await shot('night-mobile',390,844);
    await shot('night',390,844);
    await click('See crossings');
    await expect(p.getByText('10 of 20')).toBeVisible();
    await expect(p.getByText('47.62')).toBeVisible();
    await shot('crossings-desktop',1366,768);await shot('crossings-mobile',390,844);
    await shot('crossings',768,1024);
    await click('See observations');
    await expect(p.getByText('+10')).toBeVisible();
    await click('Delay');
    await click('See earlier run');
    await expect(p.getByText('177',{exact:true}).first()).toBeVisible();
    await click('See latest run');
    await expect(p.locator('.finding strong')).toHaveText('200');
    await shot('delay-desktop',1366,768);await shot('delay-mobile',390,844);
    await shot('delay',320,700);
    await click('Alert');
    const smoke=p.locator('.alert-study');
    await expect(smoke.getByText('3 s',{exact:true})).toBeVisible();
    await expect(smoke.getByText('259 ms')).toBeVisible();
    await expect(smoke.getByText('423 ms')).toBeVisible();
    await shot('receipts-small',320,700);
    await click('Try 44');await expect(smoke.getByText('No alert')).toBeVisible();
    await expect(smoke.getByText(/259 ms|423 ms/)).toHaveCount(0);
    await shot('smoke-alternate',390,844);
    await click('Missing');await expect(smoke.getByText('No data')).toBeVisible();
    await expect(smoke.getByText(/259 ms|423 ms/)).toHaveCount(0);
    await shot('smoke-missing',768,1024);
    await click('Restore 56');await expect(smoke.getByText('259 ms')).toBeVisible();
    await shot('receipts-mobile',390,844);await shot('receipts',1366,768);
    await click('3D home');await expect(p.locator('canvas').first()).toBeVisible();
    await click('Living & dining');await click('Check Living & dining');
    await expect(p.getByText(/Correct. The entrance/)).toBeVisible();
    await shot('quiz',390,844);await shot('quiz-desktop',1366,768);
    await click('Night view');await expect(btn('Day view')).toBeVisible();
    await expect(p.locator('.practice .plan[aria-busy="false"] canvas')).toBeVisible({timeout:20000});
    const signal=p.locator('.exercise-detail [role=status]');
    async function next(button:string,expected:string){
      await click(button);await expect(signal).toContainText(expected);
    }
    await click('Visitor');await next('Approach door','Visitor outside');await next('Ring bell','Doorbell rang');
    await next('Approve one visitor','Visitor confirmed');await click('Unlock door');await next('Enter home','Approved arrival');
    await expect(signal).not.toContainText('Simulated alert');
    await next('Second person follows','Second person entered');await expect(signal).toContainText('3 inside');
    await expect(p.locator('.practice .resident')).toHaveCount(3);
    await shot('visitor-mobile',390,844);await shot('visitor',1366,850);
    await next('Back one step','Approved arrival');
    await click('Door');await click('Approach door');await next('Knock once','One impact');
    await next('Repeat impact','Repeated door impacts');await next('Damage latch','Lock damage detected');
    await next('Force door open','Damaged door opened');await next('Cross threshold','Forced entry');
    await shot('forced-desktop',1366,768);await shot('forced',390,844);
    await click('Window');await next('Approach window','Movement by the window');
    await next('Break glass','Glass damage detected');await next('Cross window','Window crossing');
    await shot('window-desktop',1366,768);await shot('window-mobile',390,844);
    await shot('window',768,1024);
    await click('Sensor');await next('Disconnect contact','Window sensor offline');
    await expect(signal).toContainText('Window unknown');await shot('sensor-desktop',1366,768);await shot('sensor-mobile',390,844);
    await shot('sensor',320,700);
    await next('Restore contact','Perimeter closed');await click('Room quiz');
    await expect(p.getByText('Find the entrance')).toBeVisible();
    await p.goto(server.url+'#recording');await p.reload();
    await expect(btn('Choose video and analysis')).toBeVisible();
    await shot('intake',390,844);await shot('intake-desktop',1366,768);
    if(process.argv.includes('--duration')){
      const path=process.argv.at(-1)!;
      expect(/^recorded-\d+\.relay\.json$/.test(path)).toBeTruthy();
      await p.getByLabel('Recording and analysis files').setInputFiles([
        resolve('.relay-cache/hall-test/public-exact.mp4'),resolve('.relay-cache/hall',path)]);
      await btn('Reveal analysis').click({timeout:30000});
      await expect(p.getByText(/Unscored/)).toBeVisible();
      await p.getByLabel('Recording position').press('End');
      await expect(p.getByText('14:59.8 / 15:00.0')).toBeVisible();
      await p.locator('.event-list button').last().click();
      await expect(p.getByText(/Inward crossing ·/)).toBeVisible();
      await shot('long',1366,850);
    }
    expect(errors).toEqual([]);
    console.log('PASS isolated lab, electrical limits, drill, comparison charts, 3D practice, recording intake, responsive layout and network isolation');
  }finally{await browser.close();await server.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
