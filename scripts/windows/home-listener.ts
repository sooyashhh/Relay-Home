import express from 'express';
import {once} from 'node:events';
import {createServer} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {isIPv4} from 'node:net';
import type {homeowner} from '../../apps/server/src/homeowner';
import {listenerTLS,type ListenerTLS} from '../../apps/server/src/transport';
import {localIP} from './wireless';

// This listener cannot route to examiner controls, native camera enrollment,
// simulation endpoints or Socket.IO. No LAN listener without explicit config.
export async function startHomeListener(home:Awaited<ReturnType<typeof homeowner>>,
  ip=process.env.RELAY_HOME_BIND,domain=process.env.RELAY_HOME_HOST,port=4319,
  tls:ListenerTLS|undefined=listenerTLS(process.env.RELAY_HOME_CERT,process.env.RELAY_HOME_KEY)){
  if(!ip&&!domain&&!tls)return;
  if(!ip||!domain||!tls||!(localIP(ip)||ip==='127.0.0.1')||!/^[a-z0-9.-]+$/.test(domain))throw Error('Check home HTTPS settings');
  const cert=new X509Certificate(tls.cert);
  if(!(isIPv4(domain)?cert.checkIP(domain):cert.checkHost(domain))||
    Date.parse(cert.validTo)<Date.now()||Date.parse(cert.validFrom)>Date.now())throw Error('Check certificate name or validity');
  const app=express();
  app.disable('x-powered-by');
  app.use((req,res,next)=>{
    const from=req.socket.remoteAddress??'';
    if(!localIP(from)&&from!=='127.0.0.1')return res.sendStatus(403);
    next();
  });
  app.use('/home',home.router(true));
  const server=createServer({...tls,minVersion:'TLSv1.2',requestTimeout:8000,headersTimeout:7000},app);
  server.listen(port,ip);await once(server,'listening');
  const address=server.address();
  if(!address||typeof address==='string')throw Error('No HTTPS address');
  const origin='https://'+domain+':'+address.port;
  home.setOrigin(origin);
  return {origin,async close(){
    home.setOrigin('');
    const done=new Promise<void>(r=>server.close(()=>r()));
    server.closeAllConnections();await done;
  }};
}
