import {chromium,expect} from '@playwright/test';
import {createHash,X509Certificate} from 'node:crypto';
import {writeFile,mkdtemp,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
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
      await expect(desktop.locator('.device-link [role=timer]')).toHaveText(/Expires in [1-9]\d? s/);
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
      if(wifi){
        await expect(phone.getByLabel('Six-digit browser code')).toHaveCount(0);
        await expect(phone.getByRole('button',{name:'Scan laptop QR'})).toBeVisible();
        await phone.getByText('Having trouble connecting?').click();
        await expect(phone.getByText(/For a certificate warning/)).toBeVisible();
        await phone.getByText('Having trouble connecting?').click();
        if(label==='iPhone')for(const width of [320,390,768,1366]){
          await phone.setViewportSize({width,height:width===390?844:width===768?1024:768});
          await expect.poll(()=>phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
          // This is a disconnected screen. No QR, claim, address or profile information.
          await expect(phone.locator('canvas,video,input,[role=status]')).toHaveCount(0);
          await phone.screenshot({path:resolve('.relay-cache/pair-ready-'+width+'.png'),fullPage:true});
        }
      }
      await phone.close();
    }
    if(wifi){
      await button('Show QR code').click();
      const pixels=await desktop.locator('.home-access canvas').evaluate((el:HTMLCanvasElement)=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=480;
        const ctx=canvas.getContext('2d')!;
        ctx.drawImage(el,0,0,480,480);
        return Array.from(ctx.getImageData(0,0,480,480).data.filter((_,i)=>i%4===0));
      });
      const file=join(await mkdtemp(resolve('.relay-cache/scan-')),'invitation.y4m');
      const frame=Buffer.concat([Buffer.from('FRAME\n'),Buffer.from(pixels),Buffer.alloc(480*240,128)]);
      await writeFile(file,Buffer.concat([Buffer.from('YUV4MPEG2 W480 H480 F10:1 Ip A1:1 C420jpeg\n'),frame,frame]));
      const standalone=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-certificate-errors-spki-list='+trust,
        '--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+file]});
      try{
        const p=await standalone.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
        await p.goto(origin+'/home/');
        await p.getByRole('button',{name:'Scan laptop QR'}).click();
        await expect(p.getByRole('heading',{name:'Approve on your laptop'})).toBeVisible({timeout:15000});
        await expect(desktop.locator('.home-access b')).toHaveText(/^\d{6}$/);
        expect(await p.getByRole('status').innerText()===await desktop.locator('.home-access b').innerText()).toBe(true);
        await button('Approve device').click();
        await expect(p.getByRole('heading',{name:'Disarmed'})).toBeVisible({timeout:10000});
        console.log('PASS standalone profile camera scanner, generated QR video and explicit approval');
      }finally{await standalone.close();await unlink(file);}
      await wifi.disable();
    }
    console.log('PASS actual QR pixels, proof binding, approval, persistence and individual removal');
  }finally{await browser.close();await close();}
}
run().catch(e=>{console.error(String(e).split('Call log:')[0].replace(/[a-f0-9]{32,}/g,'[private]').slice(0,300));process.exitCode=1;});
