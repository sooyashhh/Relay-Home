import {mkdtemp,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {request} from 'node:https';
import {createServer} from 'node:net';
import {once} from 'node:events';
import type {TLSSocket} from 'node:tls';
import {X509Certificate} from 'node:crypto';
import {chromium,expect} from '@playwright/test';
import {testService} from './test-service';
import {lanPhone,onNetwork} from './windows/lan';
import {pairWindow} from './demo-session';

export async function lanFixture(){
  const dir=await mkdtemp(resolve('.relay-cache/lan-test-'));
  const host=await testService(1000,0,undefined,undefined,'replay');
  let link=lanPhone(host.radio.home,dir,0);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const close=async()=>{await browser.close();await link.close();await host.close();};
  try{
    const allowed=onNetwork('192.168.2.42',24);
    expect(allowed('192.168.2.77')).toBe(true);
    expect(allowed('192.168.3.77')).toBe(false);
    expect(allowed('::1')).toBe(false);
    await link.restore();
    expect(link.origin).toBeUndefined();
    const desktop=await pairWindow(browser,host,'examiner',true);
    const click=(name:string)=>desktop.getByRole('button',{name,exact:true}).click();
    if(!await desktop.getByRole('button',{name:'Home app & browser access'}).count())await click('Theft watch');
    await click('Home app & browser access');
    await click('Enable home Wi-Fi');
    const firstTime=desktop.getByText('First time on this phone?');
    await expect(firstTime).toBeVisible({timeout:30000});
    await firstTime.click();
    await expect(desktop.getByRole('button',{name:'Show certificate file'})).toBeVisible();
    await expect(desktop.getByText('Android setup')).toBeVisible();
    await expect(desktop.getByText('iPhone setup')).toBeVisible();
    await firstTime.click();
    const origin=link.origin!;
    const info=link.status().active!;
    const ca=new X509Certificate(await readFile(info.file));
    expect(ca.ca).toBe(true);
    expect(ca.fingerprint256).toBe(info.fingerprint);
    expect((await readFile(join(dir,'home-wifi.dpapi'))).includes('key')).toBe(false);
    const send=(data:object,path='/home/api',trust=true)=>new Promise<{status:number;cert:Buffer}>((ok,fail)=>{
      const req=request(origin+path,{method:'POST',ca:trust?ca.toString():undefined,agent:false,
        headers:{Origin:origin,'X-Relay-Home':'1','Content-Type':'application/json'}},res=>{
        const cert=(res.socket as TLSSocket).getPeerCertificate().raw;
        res.resume();res.on('end',()=>ok({status:res.statusCode!,cert}));
      });
      req.on('error',fail);req.end(JSON.stringify(data));
    });
    await expect(send({},'/home/api',false)).rejects.toThrow();
    const {status,cert}=await send({action:'read'});
    expect(status).toBe(401);
    expect(new X509Certificate(cert).verify(ca.publicKey)).toBe(true);
    expect((await send({},'/api/home-devices')).status).toBe(404);
    await click('Show browser code');
    const code=await desktop.locator('.home-access b').innerText();
    expect((await send({action:'pair',code})).status).toBe(403);
    await click('Refresh devices');
    await expect(desktop.locator('.home-access b')).toHaveCount(0);
    for(const width of [1366,390]){
      await desktop.setViewportSize({width,height:width===390?844:768});
      await desktop.locator('.home-access>div').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-12));
      expect(await desktop.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      if(width===1366){
        const codeButton=desktop.getByRole('button',{name:'Show browser code'});
        await codeButton.hover();
        await expect(codeButton).toHaveCSS('background-color','rgb(81, 70, 109)');
        await expect(codeButton).toHaveCSS('color','rgb(255, 255, 255)');
      }
      await desktop.screenshot({path:resolve('.relay-cache/wifi-'+width+'.png')});
    }
    await desktop.setViewportSize({width:1366,height:768});
    console.log('PASS opt-in, subnet, untrusted rejection, verified TLS chain + IP, private setup and QR only');
    return {host,desktop,origin,send,cert,close,async cycle(){
      await link.close();
      const port=Number(new URL(origin).port);
      let online=true;
      link=lanPhone(host.radio.home,dir,port,()=>online);
      const busy=createServer(socket=>socket.destroy());
      busy.listen(port,'127.0.0.1');
      await once(busy,'listening');
      try{
        await link.restore();
        expect(link.needsRestore).toBe(true);
        expect(link.origin).toBeUndefined();
      }finally{await new Promise<void>(done=>busy.close(()=>done()));}
      await host.radio.home.retryLan(link.restore);
      expect(link.needsRestore).toBe(false);
      expect(link.origin).toBe(origin);
      expect(link.status().active?.fingerprint).toBe(ca.fingerprint256);
      online=false;
      expect(link.needsRestore).toBe(true);
      await host.radio.home.retryLan(link.restore);
      expect(link.origin).toBeUndefined();
      expect(link.status().unavailable).toBe(true);
      await expect(send({action:'read'})).rejects.toThrow();
      online=true;
      await host.radio.home.retryLan(link.restore);
      expect(link.origin).toBe(origin);
      expect(link.status().active?.fingerprint).toBe(ca.fingerprint256);
      console.log('PASS saved adapter disappears and returns with the original TLS trust');
      expect((await send({action:'read'})).status).toBe(401);
    },async disable(){
      await desktop.getByText('Manage Wi-Fi access').click();
      await click('Turn off Wi-Fi access');
      await click('Confirm turn off');
      await expect(desktop.getByRole('button',{name:'Enable home Wi-Fi'})).toBeVisible();
      await expect(desktop.getByRole('heading',{name:'Authorized devices (0)'})).toBeVisible();
      await link.restore();
      expect(link.origin).toBeUndefined();
      await expect(send({action:'read'})).rejects.toThrow();
      console.log('PASS busy port recovery, DPAPI restore, grant removal and disabled restart');
    }};
  }catch(e){await close();throw e;}
}
