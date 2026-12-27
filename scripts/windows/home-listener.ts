import express from 'express';
import {once} from 'node:events';
import {createServer} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {isIPv4} from 'node:net';
import type {homeowner} from '../../apps/server/src/homeowner';
import {listenerTLS,type ListenerTLS} from '../../apps/server/src/transport';
import {localIP,privateAdapter,overlayIP,interfaces} from './wireless';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {lookup} from 'node:dns/promises';

async function homeAddress(domain:string){
  const candidates=await lookup(domain,{family:4,all:true});
  return interfaces().find(i=>candidates.some(c=>c.address===i.address))?.address;
}

function checkCertificate(domain:string,tls:ListenerTLS){
  const cert=new X509Certificate(tls.cert);
  if(!(isIPv4(domain)?cert.checkIP(domain):cert.checkHost(domain))||
    Date.parse(cert.validTo)<=Date.now()||Date.parse(cert.validFrom)>Date.now())throw Error('Check certificate name or validity');
}

// This listener cannot route to examiner controls, native camera enrollment,
// simulation endpoints or Socket.IO. No LAN listener without explicit config.
export async function startHomeListener(home:Awaited<ReturnType<typeof homeowner>>,
  ip=process.env.RELAY_HOME_BIND,domain=process.env.RELAY_HOME_HOST,port=4319,
  tls:ListenerTLS|undefined=listenerTLS(process.env.RELAY_HOME_CERT,process.env.RELAY_HOME_KEY),
  allowed?:(address:string)=>boolean){
  if(!ip&&!domain&&!tls)return;
  if(tls&&domain&&!ip)ip=await homeAddress(domain);
  const overlay=!!ip&&overlayIP(ip)&&ip===privateAdapter();
  if(!ip||!domain||!tls||!(overlay||localIP(ip)||ip==='127.0.0.1')||!/^[a-z0-9.-]+$/.test(domain))throw Error('Check home HTTPS settings');
  checkCertificate(domain,tls);
  const app=express();
  app.disable('x-powered-by');
  app.use((req,res,next)=>{
    const from=req.socket.remoteAddress??'';
    if(allowed&&!allowed(from))return res.sendStatus(403);
    if(overlay?(!overlayIP(from)||privateAdapter()!==ip):(!localIP(from)&&from!=='127.0.0.1'))return res.sendStatus(403);
    next();
  });
  app.use('/home',home.router(true));
  const server=createServer({...tls,minVersion:'TLSv1.2',requestTimeout:8000,headersTimeout:7000},app);
  server.listen(port,ip);await once(server,'listening');
  const address=server.address();
  if(!address||typeof address==='string')throw Error('No HTTPS address');
  const origin='https://'+domain+':'+address.port;
  home.setOrigin(origin);
  return {origin,address:address.address,async close(){
    home.setOrigin('');
    const done=new Promise<void>(r=>server.close(()=>r()));
    server.closeAllConnections();await done;
  }};
}

// A configured trusted hostname must not silently switch to a different
// phone origin when DNS, DHCP or certificate provisioning is late at login.
export function managedPhone(home:Parameters<typeof startHomeListener>[0],port=4319,
  config={ip:process.env.RELAY_HOME_BIND,domain:process.env.RELAY_HOME_HOST,
    cert:process.env.RELAY_HOME_CERT,key:process.env.RELAY_HOME_KEY}){
  if(!Object.values(config).some(Boolean))return;
  const {ip,domain,cert,key}=config;
  let link:Awaited<ReturnType<typeof startHomeListener>>;
  let chain:Buffer|undefined;
  let pending:Promise<void>|undefined,closed=false;
  async function disconnect(){
    const previous=link;
    link=chain=undefined;
    await previous?.close();
  }
  async function connect(){
    const tls=listenerTLS(cert,key);
    if(!tls||!domain)throw Error('Incomplete trusted phone configuration');
    checkCertificate(domain,tls);
    const address=ip||await homeAddress(domain);
    if(!address||!(address==='127.0.0.1'||address===privateAdapter()||
      interfaces().some(i=>i.address===address)))throw Error('Waiting for configured network');
    // Leave active invitations and streams alone on an unchanged heartbeat.
    if(link?.address===address&&chain?.equals(tls.cert))return;
    await disconnect();
    if(closed)return;
    const result=await startHomeListener(home,address,domain,port,tls);
    if(closed)await result?.close();
    else if(result){
      link=result;chain=tls.cert;
      if(!port)port=Number(new URL(result.origin).port);
    }
  }
  return {
    get origin(){return link?.origin;},
    restore(){
      if(closed)return Promise.resolve();
      pending??=connect().catch(async error=>{
        await disconnect();
        throw error;
      }).finally(()=>{pending=undefined;});
      return pending;
    },
    async close(){
      closed=true;
      await pending?.catch(()=>undefined);
      await disconnect();
    },
  };
}

// Optional setup on a laptop already joined to the owner's private network.
// The CLI obtains the certificate and key on stdout. Never log this output.
export async function startPrivatePhone(home:Awaited<ReturnType<typeof homeowner>>){
  const ip=privateAdapter();
  if(!ip)throw Error('No private adapter');
  const cli=join(process.env.ProgramFiles!,'Tailscale','tailscale.exe');
  const run=async(...args:string[])=>(await promisify(execFile)(cli,args,{timeout:30000,windowsHide:true})).stdout;
  const status=JSON.parse(await run('status','--json'));
  const name=String(status.Self?.DNSName??'').replace(/\.$/,'').toLowerCase();
  if(!/^[a-z0-9-]+\.[a-z0-9.-]+\.ts\.net$/.test(name)||!status.Self?.TailscaleIPs?.includes(ip))throw Error('Private address unavailable');
  const pem=await run('cert','--cert-file=-','--key-file=-',name);
  const cert=pem.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g)?.join('\n');
  const key=pem.match(/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA |EC )?PRIVATE KEY-----/)?.[0];
  if(!cert||!key)throw Error('Certificate unavailable');
  const link=await startHomeListener(home,ip,name,4319,{cert:Buffer.from(cert),key:Buffer.from(key)});
  if(!link)throw Error('Check private network');
  return link;
}
