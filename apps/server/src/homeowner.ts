import express from 'express';
import {randomInt,randomBytes,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {z} from 'zod';
import type {Store} from './store';
import type {WatchState} from '@relay/core';
import type {VisionReply} from '../../../packages/core/src/camera-sample';
import {profiles,type Profile} from '../../../packages/core/src/protection';
import {powerMonitor,type PowerMode,type HomeData,type HomeFrame} from '../../../packages/core/src/home';

const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const loopback=(ip?:string)=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip??'');
const pin=z.string().regex(/^\d{6}$/);
const api=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('read'),after:z.int().nonnegative().optional(),localPreview:z.boolean().optional()}),
  z.strictObject({action:z.literal('receipt'),id:z.uuid()}),
  z.strictObject({action:z.literal('ack'),id:z.uuid()}),
  z.strictObject({action:z.literal('disarm'),id:z.uuid(),pin}),
  z.strictObject({action:z.literal('arm'),gate:z.unknown(),pin,sound:z.boolean()}),
  z.strictObject({action:z.literal('sos'),mode:z.enum(['loud','silent','stop'])}),
  z.strictObject({action:z.literal('logout')}),
]);
type Emergency=NonNullable<HomeData['emergency']>;
export type PhoneFeed={
  command:(device:string,request:unknown)=>Promise<unknown>;
  frame:(device:string,stream:string,seq:number,width:number,height:number,rgba:Buffer)=>void;
  owns:(device:string)=>boolean;
};
type Actions={read:()=>WatchState;ack:(id:string)=>Promise<void>;disarm:(id:string,pin:string)=>Promise<void>;
  camera:(body:unknown)=>Promise<unknown>|undefined};
export async function homeowner(store:Store,actions:Actions){
  type Review=(req:{session:string;raw:Buffer;at:number;profile:Profile;family:boolean;fall:boolean})=>Promise<VisionReply>;
  let review:Review|undefined,reviewBusy=false;
  let sequence:{id:string;next:number;expires:number}|undefined;
  // Only fixed-size pixels are accepted. No file parser, paths, event writes,
  // device commands, enrollment or notification targets in this route.
  const reviewRoute=(examiner=false):express.RequestHandler[]=>[
    async(req,res,next)=>{
      const site=req.protocol+'://'+req.get('host');
      if(req.get('origin')!==site||req.get('X-Relay-Home')!=='1'||!req.is('application/octet-stream'))
        return void res.sendStatus(403);
      if(examiner){
        if(!loopback(req.socket.remoteAddress)||res.locals.role!=='examiner')return void res.sendStatus(403);
      }else{
        const name=req.secure?'__Host-relay-home=':'relay-local-home=';
        const raw=req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith(name))?.slice(name.length);
        if(!raw||raw.length>64||!await store.authorized(digest(raw),site))return void res.sendStatus(401);
        res.locals.reviewer=digest(raw);
      }
      next();
    },
    express.raw({type:'application/octet-stream',limit:416*416*4,inflate:false}),
    async(req,res)=>{
      const id=req.get('X-Review-Id'),at=Number(req.get('X-Review-Time')),profile=req.get('X-Review-Profile') as Profile;
      const family=req.get('X-Review-Family')==='1';
      if(family&&!examiner)return void res.sendStatus(403);
      if(!id||!z.uuid().safeParse(id).success||!profiles.includes(profile)||!Number.isSafeInteger(at)||at<0||at>1800000||
        !Buffer.isBuffer(req.body)||req.body.length!==416*416*4)return void res.sendStatus(400);
      if(!examiner&&!await store.authorized(res.locals.reviewer,req.protocol+'://'+req.get('host')))return void res.sendStatus(401);
      if(!review)return void res.sendStatus(503);
      if(actions.read().id||reviewBusy)return void res.sendStatus(409);
      const session='review-'+digest((res.locals.reviewer??'desktop')+id);
      // A new scan may supersede a cancelled one. Never mix their visit histories.
      if(at!==0&&(!sequence||sequence.id!==session||sequence.next!==at||sequence.expires<Date.now()))
        return void res.sendStatus(409);
      sequence=undefined;
      reviewBusy=true;
      try{
        const out=await review({session,at,profile,raw:req.body,
          family,fall:req.get('X-Review-Fall')==='1'});
        if(!out.bodies)return void res.sendStatus(503);
        sequence={id:session,next:at+200,expires:Date.now()+14000};
        const {bodies,support,signal,extra,degraded}=out;
        res.json({bodies,support,signal,extra,degraded});
      }finally{reviewBusy=false;}
    },
  ];
  let phone:PhoneFeed|undefined;
  const power=powerMonitor(await store.powerEvents());
  let origin='',challenge='',validUntil=0,attempts=0,emergency:Emergency|undefined;
  let alarm:((mode:Emergency['action'])=>string)|undefined;
  let invitation:{hash:string;until:number;claim?:{id:string;proof:string;label:string;digits:string;approved:boolean}}|undefined;
  let stopOverlay:(()=>Promise<void>)|undefined;
  let lan:{readonly enabled:boolean;readonly savedOrigin?:string;status:()=>{active?:unknown;unavailable:boolean};enable:(id:string)=>Promise<void>;disable:()=>Promise<void>;reveal:()=>void}|undefined;
  let autoSetup:(()=>Promise<void>)|undefined;
  let pending=Promise.resolve();
  const label=(agent='')=>/iPhone|iPad/i.test(agent)?'iPhone or iPad':/Android/i.test(agent)?'Android':/Windows/i.test(agent)?'Windows browser':'Web browser';
  function exclusive<T>(fn:()=>Promise<T>){
    const job=pending.then(fn);pending=job.then(()=>{},()=>{});return job;
  }
  async function setup(req:express.Request,res:express.Response){
    if(!loopback(req.socket.remoteAddress)||res.locals.role!=='examiner')return res.sendStatus(403);
    const action=req.body?.action;
    if(!['issue','status','revoke','cancel','invite','approve','deny','forget','enable','wifi','wifiOff','certificate','overlayOff'].includes(action))return res.sendStatus(400);
    res.set('Cache-Control','no-store');
    const reply=await exclusive(async()=>{
      if(action==='enable'&&autoSetup&&!origin&&!lan?.status().unavailable){
        try{await autoSetup();}catch{return {error:'Connect both devices to Tailscale and enable HTTPS for this network, then try again.'};}
      }
      if(action==='overlayOff'&&origin&&stopOverlay&&!lan?.enabled){
        await store.revokeOrigin(origin);
        await stopOverlay();
      }
      if(action==='wifi'&&lan&&!origin&&!lan.status().unavailable){
        try{await lan.enable(req.body.id);await store.revokeOrigin(origin);}
        catch{return {error:'Could not start Wi-Fi. Reconnect to your home network, close any other hub and refresh devices.'};}
      }
      if(action==='wifiOff'&&lan&&(lan.status().active||lan.status().unavailable)){
        const target=origin||lan.savedOrigin;
        if(target)await store.revokeOrigin(target);
        try{await lan.disable();}catch{return {error:'Could not remove Wi-Fi setup. Close the hub and check your Windows account.'};}
      }
      if(action==='certificate')lan?.reveal();
      if(invitation&&Date.now()>=invitation.until)invitation=undefined;
      if(action!=='status')challenge='';
      if(['issue','revoke','cancel','deny','invite'].includes(action))invitation=undefined;
      let link:string|undefined;
      if(action==='invite'&&origin){
        const nonce=randomBytes(32).toString('hex');
        invitation={hash:digest(nonce),until:Date.now()+90000};
        link=origin+'/home/#join='+nonce;
      }
      if(action==='approve'&&invitation?.claim&&invitation.claim.id===req.body.id)invitation.claim.approved=true;
      if(action==='forget'&&typeof req.body.id==='string'&&/^[a-f0-9]{24}$/.test(req.body.id))await store.forgetDevice(req.body.id);
      if(action==='revoke')await store.revoke();
      if(action==='issue'){
        challenge=String(randomInt(100000,1000000));validUntil=Date.now()+300000;attempts=5;
      }
      const claim=invitation?.claim,devices=await store.devices();
      return {url:origin?origin+'/home/':null,count:devices.length,devices,link,lan:lan?.status(),until:invitation?.until,canEnable:!!autoSetup,
        claim:claim?{id:claim.id,label:claim.label,digits:claim.digits,approved:claim.approved}:undefined,
        ...(action==='issue'?{code:challenge,validUntil}:{})};
    });
    res.status('error' in reply?409:200).json(reply);
  }
  function router(remote=false){
    const app=express.Router();
    app.use((req,res,next)=>{
      const host=req.get('host')??'';
      if(remote?(!origin||!req.secure||'https://'+host!==origin):
        (!loopback(req.socket.remoteAddress)||! /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)))return res.sendStatus(403);
      res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; connect-src 'self'; img-src 'self' data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"});
      next();
    });
    // Authenticate before allocating a frame. Only the hub interprets pixel data.
    app.post('/frame',async(req,res,next)=>{
      const site='https://'+req.get('host');
      if(!remote||!req.secure||!phone||req.get('origin')!==site||req.get('X-Relay-Home')!=='1'||!req.is('application/octet-stream'))
        return res.sendStatus(403);
      const token=req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith('__Host-relay-home='))?.slice(18);
      if(!token||token.length>64||!await store.authorized(digest(token),site))return res.sendStatus(401);
      const device=digest(token);
      if(!phone.owns(device))return res.sendStatus(409);
      res.locals.device=device;
      next();
    },express.raw({type:'application/octet-stream',limit:416*416*4,inflate:false}),async(req,res)=>{
      const device=res.locals.device;
      if(!phone||!await store.authorized(device,'https://'+req.get('host')))return res.sendStatus(401);
      phone.frame(device,req.get('X-Relay-Stream')??'',Number(req.get('X-Relay-Seq')),
        Number(req.get('X-Relay-Width')),Number(req.get('X-Relay-Height')),req.body);
      res.sendStatus(204);
    });
    app.post('/review',...reviewRoute());
    app.use(express.json({limit:'3kb'}));
    app.post('/api',async(req,res)=>{
      if(remote&&lan?.enabled)res.set('X-Relay-Pairing','qr');
      const site=req.protocol+'://'+req.get('host');
      const error=(status:number,message:string)=>res.status(status).json({error:message});
      if(req.get('origin')!==site||!req.is('application/json')||req.get('X-Relay-Home')!=='1')return error(403,'Use the home app');
      const name=req.secure?'__Host-relay-home':'relay-local-home';
      const cookie={httpOnly:true,sameSite:'strict' as const,secure:req.secure,path:'/'};
      if(req.body?.action==='join'||req.body?.action==='collect'){
        if(!remote||!req.secure)return error(403,'Use the private phone link');
        return exclusive(async()=>{
          const {action,proof,nonce}=req.body;
          if(!invitation||invitation.until<=Date.now()||typeof proof!=='string'||!/^[a-f0-9]{64}$/.test(proof))
            return error(410,'This invitation ended. Show a new QR code on the laptop.');
          if(action==='join'&&!invitation.claim&&typeof nonce==='string'&&digest(nonce)===invitation.hash){
            invitation.hash='';
            invitation.claim={id:randomBytes(16).toString('hex'),digits:String(randomInt(100000,1000000)),
              proof:digest(proof),label:label(req.get('user-agent')),approved:false};
          }
          const claim=invitation.claim;
          if(!claim||claim.proof!==digest(proof))return error(410,'Request another QR code on the laptop.');
          if(!claim.approved||action==='join')return res.json({digits:claim.digits,until:invitation.until});
          invitation=undefined;
          const value=randomBytes(32).toString('base64url');
          await store.grant(digest(value),site,new Date(Date.now()+30*86400000),claim.label+' · '+claim.digits.slice(-3));
          res.cookie(name,value,{...cookie,maxAge:30*86400000});return res.json({ok:true});
        });
      }
      if(req.body?.action==='pair'){
        if(remote&&lan?.enabled)return error(403,'Scan the QR code and approve on the laptop.');
        const token=await exclusive(async()=>{
          if(!challenge||attempts<=0||Date.now()>=validUntil)return;
          attempts--;
          if(req.body.code!==challenge)return;
          challenge='';
          const value=randomBytes(32).toString('base64url');
          await store.grant(digest(value),site,new Date(Date.now()+30*86400000),label(req.get('user-agent')));
          return value;
        });
        if(!token)return error(401,'Code expired or incorrect. Request another on the hub.');
        res.cookie(name,token,{...cookie,maxAge:30*86400000});return res.json({ok:true});
      }
      const raw=req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1);
      if(!raw||raw.length>64||!await store.authorized(digest(raw),site))return error(401,'Connect this device');
      if(['phoneStart','phoneStop','phoneArm','phoneVisitor'].includes(req.body?.action)){
        if(!remote||!phone)return error(403,'Pair this device with the Windows hub over HTTPS first.');
        return res.json(await phone.command(digest(raw),req.body));
      }
      const parsed=api.safeParse(req.body);
      if(!parsed.success)return error(400,'Check the request and PIN');
      const c=parsed.data;
      if(c.action==='logout'){
        await store.revoke(digest(raw));res.clearCookie(name,cookie);return res.json({ok:true});
      }
      if(c.action==='read'){
        const frame=await actions.camera({action:'read',after:c.after}) as HomeFrame|undefined;
        const incidents=(await store.watchIncidents()).map(({evidenceRefs,...i})=>({...i,evidenceCount:evidenceRefs.length}));
        if(frame?.phone){
          frame.mine=phone?.owns(digest(raw));
          if(frame.mine&&c.localPreview)delete frame.bitmap;
        }
        const data:HomeData={canPublish:remote&&!!phone,frame,incidents,watch:actions.read(),now:Date.now(),power:power.read(),emergency};
        return res.json(data);
      }
      if(c.action==='ack')await actions.ack(c.id);
      if(c.action==='receipt')await store.watchDelivery(c.id,'home','received');
      if(c.action==='disarm')await actions.disarm(c.id,c.pin);
      if(c.action==='arm'){
        const arm=actions.camera(c);
        if(!arm)return error(409,'Prepare the camera on the hub first');
        await arm;
      }
      if(c.action==='sos'){
        if(!alarm)return error(409,'Emergency link unavailable');
        if(c.mode!=='stop'&&emergency&&emergency.action!=='stop'&&Date.now()-emergency.at<5000)
          return error(429,'SOS already raised');
        emergency={action:c.mode,at:Date.now(),delivery:alarm(c.mode)};
        return res.json(emergency);
      }
      return res.json({ok:true});
    });
    app.use(express.static(resolve('apps/web/dist/home'),{dotfiles:'deny',cacheControl:false}));
    app.use((_req,res)=>{res.sendStatus(404);});
    app.use((err:Error&{status?:number},_req:express.Request,res:express.Response,next:express.NextFunction)=>{
      if(res.headersSent)return next(err);
      const status=err.status??500;
      res.status(status).json({error:status>=500||err instanceof SyntaxError?'Hub unavailable':err.message});
    });
    return app;
  }
  return {router,setup,
    reviewRoute,setReview:(handler?:Review)=>{review=handler;},
    setPhone:(controller?:PhoneFeed)=>{phone=controller;},
    setOrigin:(address:string)=>{origin=address;invitation=undefined;},
    setLan:(controller:NonNullable<typeof lan>)=>{lan=controller;},
    retryLan:(restore:()=>Promise<void>)=>exclusive(async()=>{if(lan&&(lan.enabled||(!origin&&lan.status().unavailable)))await restore();}),
    setAutoSetup:(fn:()=>Promise<void>,stop?:()=>Promise<void>)=>{autoSetup=fn;stopOverlay=stop;},
    setAlarm:(fn:typeof alarm)=>{alarm=fn;},
    async samplePower(mode:PowerMode,at=Date.now()){
      const change=power.sample(mode,at);
      if(change)await store.recordPower(change);
      return power.read().mode;
    },
  };
}
