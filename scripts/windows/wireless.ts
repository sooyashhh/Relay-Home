import { execFile } from 'node:child_process';
import { createHash, randomBytes, randomInt, X509Certificate } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:https';
import { isIPv4 } from 'node:net';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { z } from 'zod';
import { maxGap,nightReport } from './night-check';
import {watchModes,watchSignals} from '../../packages/core/src/watch';
import type { createService } from '../../apps/server/src/service';

type Radio=Awaited<ReturnType<typeof createService>>['radio'];
type Device={hash:string;since:number};
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const localIP=(ip:string)=>isIPv4(ip)&&/^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip);
// Shared carrier space alone is not evidence of a trusted overlay.
export const overlayIP=(ip:string)=>isIPv4(ip)&&ip.startsWith('100.')&&Number(ip.split('.')[1])>=64&&Number(ip.split('.')[1])<=127;
export function privateAdapter(){
  const matches=Object.entries(networkInterfaces()).filter(([name])=>/^Tailscale(?:\s+\d+)?$/i.test(name))
    .flatMap(([,items])=>(items??[]).filter(e=>!e.internal&&overlayIP(e.address)).map(e=>e.address));
  return matches.length===1?matches[0]:undefined;
}
export function interfaces(){
  return Object.entries(networkInterfaces()).flatMap(([name,entries])=>
    (entries??[]).filter(e=>!e.internal&&localIP(e.address)).map(e=>({name,address:e.address})))
    .sort((a,b)=>Number(/wi-?fi|wireless/i.test(b.name))-Number(/wi-?fi|wireless/i.test(a.name)));
}
async function identity(dir:string){
  const path=join(dir,'wifi-identity.json');
  try{return JSON.parse(await readFile(path,'utf8')) as {pfx:string;cert:string;pass:string};}
  catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  // Windows' certificate library. No CA installation or machine certificate store.
  const script=String.raw`
$ErrorActionPreference="Stop"
$rsa=[Security.Cryptography.RSACng]::new(2048)
$request=[Security.Cryptography.X509Certificates.CertificateRequest]::new("CN=Relay Home",$rsa,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
$cert=$request.CreateSelfSigned([DateTimeOffset]::UtcNow.AddMinutes(-15),[DateTimeOffset]::UtcNow.AddYears(5))
$pass=[guid]::NewGuid().ToString()
[PSCustomObject]@{ pass=$pass; pfx=[Convert]::ToBase64String($cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,$pass)); cert=[Convert]::ToBase64String($cert.RawData) } | ConvertTo-Json -Compress
`;
  const {stdout}=await promisify(execFile)(join(process.env.SystemRoot!,'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:25000});
  const result=JSON.parse(stdout);
  await writeFile(path,JSON.stringify(result),{flag:'wx',mode:0o600});
  return result as {pfx:string;cert:string;pass:string};
}
const six=z.string().regex(/^\d{6}$/);
const arm=z.strictObject({mode:z.enum(watchModes),code:six,pin:six});
export async function wireless(data:string,ip:string,radio:Radio,port=4318){
  const overlay=overlayIP(ip)&&privateAdapter()===ip;
  if(!localIP(ip)&&ip!=='127.0.0.1'&&!overlay)throw Error('Choose a private network');
  const tls=await identity(data);
  const fingerprint=new X509Certificate(Buffer.from(tls.cert,'base64')).fingerprint256.replaceAll(':','');
  const file=join(data,'paired-receiver.json');
  let device:Device|null=JSON.parse(await readFile(file,'utf8').catch(()=> 'null'));
  let challenge='',expires=0,left=0,enabled=true,owner='';
  const report=await nightReport(data);
  let last=0,supportsChecks=false,proof='',sent=0,confirmed=0;
  let emergency='',raised=0,accepted=0,received=0,incoming='',sosCapable=false;
  const receivedEvents=new Set<string>();
  function health(){
    const now=Date.now();
    const online=enabled&&!!device&&!!last&&now>=last&&now-last<=maxGap;
    return {paired:!!device,online,last,overlay,checks:supportsChecks, ...report.snapshot(),
      test:!proof?'idle':confirmed?'confirmed':now-sent>30000?'expired':'waiting',
      delay:confirmed?confirmed-sent:null};
  }
  const server=createServer({pfx:Buffer.from(tls.pfx,'base64'),passphrase:tls.pass,minVersion:'TLSv1.2',
    requestTimeout:8000,headersTimeout:7000,maxHeaderSize:2048},async(req,res)=>{
    const send=(status:number,obj:object={})=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(obj));
    };
    const addr=req.socket.remoteAddress??'';
    if(!enabled||!(ip==='127.0.0.1'?addr===ip:overlay?overlayIP(addr)&&privateAdapter()===ip:localIP(addr))||req.method!=='POST'||
      req.headers.origin||!req.headers['content-type']?.startsWith('application/json'))return send(403);
    try{
      let input='';
      for await(const chunk of req){input+=chunk;if(input.length>1024)return send(413);}
      const body=JSON.parse(input);
      if(req.url==='/pair'){
        if(!challenge||expires<=Date.now()||left<=0)return send(401);
        left--;
        if(!six.safeParse(body?.code).success||body.code!==challenge)return send(401);
        challenge='';
        const token=randomBytes(32).toString('base64url');
        const grant={hash:hash(token),since:Date.now()};
        await writeFile(file,JSON.stringify(grant),{mode:0o600});
        if(!enabled)return send(403);
        await report.finish('interrupted');
        last=0;proof='';supportsChecks=false;confirmed=0;
        emergency=incoming='';raised=accepted=received=0;sosCapable=false;
        device=grant;receivedEvents.clear();
        return send(200,{token});
      }
      const token=req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
      if(!token||!device)return send(401);
      if(req.url==='/camera'){
        if(hash(token)!==owner||!['pulse','disarm'].includes(body?.action))return send(401);
        return send(200,await radio.update(token,body));
      }
      if(hash(token)!==device.hash)return send(401);
      if(req.url==='/sos'){
        const {id}=z.strictObject({id:z.uuid()}).parse(body);
        if(id!==incoming){
          if(Date.now()-received<3000)return send(429);
          incoming=id;received=Date.now();
          console.log('PHONE_SOS');
        }
        return send(200,{received:id});
      }
      if(req.url==='/arm'){
        const cmd=arm.parse(body);
        const grant=await radio.arm(addr,cmd.code,cmd.mode,cmd.pin);
        owner=hash(grant.token);
        return send(200,grant);
      }
      if(req.url!=='/status')return send(404);
      last=Date.now();
      supportsChecks=body?.checks===true;
      sosCapable=body?.sosCapable===true;
      if(emergency&&!accepted&&body?.sosReceipt===emergency&&last>=raised&&last-raised<=60000)accepted=last;
      const sos=sosCapable&&emergency&&!accepted&&last>=raised&&last-raised<=60000?emergency:undefined;
      report.poll();
      if(proof&&!confirmed&&last>=sent&&last-sent<=30000&&body?.receipt===proof)confirmed=last;
      const check=proof&&!confirmed&&supportsChecks&&last-sent<=30000?proof:undefined;
      const s=radio.read();
      const since=device.since;
      const events=s.events.filter(e=>(!e.observation||e.observation.sourceKind==='live')&&(Date.parse(e.at)>=since||e.id===s.id)&&
        [...watchSignals,'interrupted'].includes(e.kind))
        .map(({id,kind,source,mode,observation})=>({id,kind,source,
          ...(observation&&(body?.eventReceipts===true||['intrusion','lost'].includes(kind))?{eventId:observation.eventId}:{}),
          ...(mode==='door'||mode==='window'?{mode}:{})})).reverse();
      if(body?.eventReceipts===true){
        const ids=z.array(z.uuid()).max(12).parse(body.receivedEvents??[]);
        for(const id of ids){
          if(receivedEvents.has(id)||!events.some(e=>e.eventId===id&&e.source==='laptop'))continue;
          await radio.delivery(id,'android','received');
          receivedEvents.add(id);
        }
        for(const id of receivedEvents)if(!events.some(e=>e.eventId===id))receivedEvents.delete(id);
      }
      return send(200,{armed:!!s.id,source:s.source,alarm:s.alarm,feedLost:s.feedLost,events,check,sos});
    }catch{return send(400);}
  });
  server.maxConnections=12;
  server.setTimeout(9000);
  server.listen(port,ip);
  await once(server,'listening');
  const address=server.address();
  if(!address||typeof address==='string')throw Error('No network address');
  return {
    port:address.port,
    emergency(start=false){
      if(start&&device&&(!emergency||accepted||Date.now()-raised>60000)){
        emergency=randomBytes(16).toString('hex');raised=Date.now();accepted=0;
      }
      const delivery=!device?'No phone paired':!emergency?'':accepted?'Android notification confirmed':
        Date.now()-raised>60000?'Phone receipt unconfirmed':!health().online?'Phone offline · Waiting up to 60 s':
        !sosCapable?'Update the Android app for SOS':'Waiting for Android notification';
      return {delivery,received,raised};
    },
    health,
    pairing:()=>!!challenge&&left>0&&Date.now()<expires,
    cancelPairing(){challenge='';expires=0;left=0;},
    testAlert(){
      if(!health().online||!supportsChecks||health().test==='waiting')throw Error('Check the phone connection');
      proof=randomBytes(16).toString('hex');sent=Date.now();confirmed=0;
    },
    async night(start:boolean){
      if(!start)return report.finish('stopped');
      if(!health().online)throw Error('Connect the receiver first');
      await report.start();
    },
    issue(){
      challenge=String(randomInt(100000,1000000));left=5;expires=Date.now()+300000;
      return {ip,code:challenge,fingerprint:fingerprint.slice(0,24)};
    },
    async close(revoke=false){
      enabled=false;challenge='';owner='';
      const closed=new Promise<void>(r=>server.close(()=>r()));
      server.closeAllConnections();
      await closed;
      await report.finish('interrupted');
      if(revoke)await writeFile(file,'null');
    },
  };
}
