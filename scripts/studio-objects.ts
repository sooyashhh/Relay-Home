import {chromium,expect} from '@playwright/test';
import {OrthographicCamera,Vector3} from 'three';
import {mkdir} from 'node:fs/promises';
import {testService} from './test-service';
import {pairWindow} from './demo-session';

async function check(){
  const host=await testService();
  const dir='.relay-cache/studio';
  try{
    await mkdir(dir,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    try{
      const page=await browser.newPage({viewport:{width:1366,height:768}});
      const errors:string[]=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(host.url+'/examiner#hands-on');
      const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
      await page.getByLabel('Pairing code').fill(host.code('examiner'));
      await click('Pair device');
      const surface=page.locator('.apartment canvas');
      const seq=(n:number)=>expect(page.locator('.demo-caption>span')).toHaveText('Observation '+n);
      await page.getByLabel('Entry hour').selectOption('18');
      await click('Free play');await seq(1);
      const stage=page.locator('.stage');
      async function object(name:string,x:number,y:number,z:number){
        await page.waitForTimeout(850);
        const rect=(await surface.boundingBox())!;
        const a=rect.width/rect.height,h=Math.max(4.82,6.14/a);
        const camera=new OrthographicCamera(-h*a,h*a,h,-h,.1,80);
        const kitchen=name==='Kitchen hotplate';
        const target=kitchen?new Vector3(7.15,.68,5.68):new Vector3(1.08,.64,4.16);
        camera.position.copy(target).add(kitchen?new Vector3(-6,14,12):new Vector3(5,13,15));
        camera.lookAt(target);
        camera.zoom=kitchen?2.03:2.21;camera.updateProjectionMatrix();camera.updateMatrixWorld();
        const point=new Vector3(x,y,z).project(camera);
        const left=rect.x+(1+point.x)*rect.width/2,top=rect.y+(1-point.y)*rect.height/2;
        await page.mouse.move(left,top);
        await expect(surface).toHaveAttribute('title',name);
        await page.mouse.click(left,top);
      }
      await object('Front door',0,.76,3.8);await seq(2);
      await page.waitForTimeout(520);
      await stage.screenshot({path:dir+'/door-open.png'});
      await click('Walk in');
      await seq(3);
      for(const t of [0,120,430]){
        await page.waitForTimeout(t);
        await stage.screenshot({path:dir+'/crossing-'+t+'.png'});
      }
      await object('Shelf parcel',1.32,.88,3.6);await seq(4);
      await expect(page.locator('.signal strong')).toHaveText('Absent');
      await click('Return parcel');await seq(5);
      await click('Smoke');
      await object('Kitchen hotplate',6.9,.91,6.76);await seq(6);
      await click('+1 s');await seq(7);
      await stage.screenshot({path:dir+'/hob.png'});
      await expect(page.locator('.demo-outcome')).toContainText('45-index threshold');
      expect(errors).toEqual([]);
      console.log('PASS | Ray-picked physical door, parcel and hob at 1366x768. Entry crossing and measured smoke incident.');
    }finally{await browser.close();}
    const basic=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
    try{
      const resident=await pairWindow(basic,host,'viewer',true);
      const faculty=await pairWindow(basic,host,'examiner',true);
      await expect(faculty.locator('.no-orbit')).toContainText('WebGL unavailable');
      await expect(resident.locator('.hob-effect.smoke')).toHaveCount(1);
      await expect(resident.locator('.resident').first()).toBeVisible();
      await faculty.getByRole('button',{name:'Floor plan',exact:true}).click();
      await faculty.locator('.plan[aria-busy=false] canvas').waitFor();
      await faculty.locator('.plan').screenshot({path:dir+'/fallback.png'});
      await faculty.getByRole('button',{name:'Clear air',exact:true}).click();
      await expect(resident.locator('.hob-effect.smoke')).toHaveCount(0);
      console.log('PASS | Browser pairing, plan, tracks and smoke recovery without WebGL.');
    }finally{await basic.close();}
  }finally{await host.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
