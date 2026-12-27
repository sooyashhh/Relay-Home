import {chromium,expect} from '@playwright/test';
import {createHash,X509Certificate} from 'node:crypto';
import jsQR from 'jsqr';
import {pairWindow} from './demo-session';
import {homeFixture} from './home-fixture';

import {lanFixture} from './lan-fixture';

async function run(){
  const wifi=process.argv.includes('--wifi')?await lanFixture():undefined;
  const {host,origin,cert,close,send}=wifi??await homeFixture();
  const trust=createHash('sha256').update(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'})).digest('base64');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-certificate-errors-spki-list='+trust]});
  try{
    const desktop=wifi?.desktop??await pairWindow(browser,host,'examiner',true);
    const button=(name:string)=>desktop.getByRole('button',{name,exact:true});
    desktop.setDefaultTimeout(6500);
    if(!wifi&&!await button('Home app & browser access').count())await button('Theft watch').click();
    if(!wifi)await button('Home app & browser access').click();
    for(const label of ['iPhone','Android']){
      const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 ('+label+')'});
      const started=Date.now();
      await button('Show QR code').click();
      const qr=desktop.locator('.home-access canvas');
      await expect(qr).toBeVisible();
      const image=await qr.evaluate((el:HTMLCanvasElement)=>({width:el.width,pixels:Array.from(el.getContext('2d')!.getImageData(0,0,el.width,el.height).data)}));
      const url=jsQR(new Uint8ClampedArray(image.pixels),image.width,image.width)?.data;
      if(!url||!url.startsWith(origin+'/home/#join='))throw Error('QR failed to decode');
      await phone.goto(url);
      await expect(phone.getByRole('heading',{name:'Approve on your laptop'})).toBeVisible();
      const match=desktop.locator('.home-access b');
      await expect(match).toHaveText(/^\d{6}$/);
      expect(await phone.getByRole('status').innerText()===await match.innerText()).toBe(true);
      expect(new URL(phone.url()).hash).toBe('');
      expect((await send({action:'join',nonce:url.split('=')[1],proof:'a'.repeat(64)})).status).toBe(410);
      expect((await phone.context().cookies()).length).toBe(0);
      await button('Approve device').click();
      await expect(phone.getByRole('heading',{name:'Disarmed'})).toBeVisible();
      console.log('QR decode to approved browser including UI actions',label,Date.now()-started,'ms');
      if(wifi&&label==='iPhone')await wifi.cycle();
      await phone.reload();
      await expect(phone.getByRole('heading',{name:'Disarmed'})).toBeVisible();
      await button('Remove device').click();await button('Confirm removal').click();
      await expect(phone.getByRole('heading',{name:'Connect your home'})).toBeVisible();
      if(wifi)await expect(phone.getByLabel('Six-digit browser code')).toHaveCount(0);
      await phone.close();
    }
    await wifi?.disable();
    console.log('PASS actual QR pixels, proof binding, approval, persistence and individual removal');
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(String(e).split('Call log:')[0].replace(/[a-f0-9]{32,}/g,'[private]').slice(0,300));process.exitCode=1;});
