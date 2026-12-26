import express from 'express';
import {randomInt,randomBytes,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {z} from 'zod';
import type {Store} from './store';
import type {WatchState} from '@relay/core';
import {powerMonitor,type PowerMode,type HomeData,type HomeFrame} from '../../../packages/core/src/home';

const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const loopback=(ip?:string)=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip??'');
const pin=z.string().regex(/^\d{6}$/);
const api=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('read'),after:z.int().nonnegative().optional()}),
  z.strictObject({action:z.literal('receipt'),id:z.uuid()}),
  z.strictObject({action:z.literal('ack'),id:z.uuid()}),
  z.strictObject({action:z.literal('disarm'),id:z.uuid(),pin}),
  z.strictObject({action:z.literal('arm'),gate:z.unknown(),pin,sound:z.boolean()}),
  z.strictObject({action:z.literal('sos'),mode:z.enum(['loud','silent','stop'])}),
  z.strictObject({action:z.literal('logout')}),
]);
type Emergency=NonNullable<HomeData['emergency']>;
type Actions={read:()=>WatchState;ack:(id:string)=>Promise<void>;disarm:(id:string,pin:string)=>Promise<void>;
  camera:(body:unknown)=>Promise<unknown>|undefined};
export async function homeowner(store:Store,actions:Actions){
  const power=powerMonitor(await store.powerEvents());
  let origin='',challenge='',validUntil=0,attempts=0,emergency:Emergency|undefined;
  let alarm:((mode:Emergency['action'])=>string)|undefined;
  let pending=Promise.resolve();
  function exclusive<T>(fn:()=>Promise<T>){
    const job=pending.then(fn);pending=job.then(()=>{},()=>{});return job;
  }
  async function setup(req:express.Request,res:express.Response){
    if(!loopback(req.socket.remoteAddress)||res.locals.role!=='examiner')return res.sendStatus(403);
    const action=req.body?.action;
    if(!['issue','status','revoke','cancel'].includes(action))return res.sendStatus(400);
    const reply=await exclusive(async()=>{
      if(action!=='status')challenge='';
      if(action==='revoke')await store.revoke();
      if(action==='issue'){
        challenge=String(randomInt(100000,1000000));validUntil=Date.now()+300000;attempts=5;
      }
      return {url:origin?origin+'/home/':null,count:await store.countOwners(),
        ...(action==='issue'?{code:challenge,validUntil}:{})};
    });
    res.json(reply);
  }
  function router(remote=false){
    const app=express.Router();
    app.use((req,res,next)=>{
      const host=req.get('host')??'';
      if(remote?(!origin||!req.secure||'https://'+host!==origin):
        (!loopback(req.socket.remoteAddress)||! /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)))return res.sendStatus(403);
      res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"});
      next();
    });
    app.use(express.json({limit:'3kb'}));
    app.post('/api',async(req,res)=>{
      const site=req.protocol+'://'+req.get('host');
      const error=(status:number,message:string)=>res.status(status).json({error:message});
      if(req.get('origin')!==site||!req.is('application/json')||req.get('X-Relay-Home')!=='1')return error(403,'Use the home app');
      const name=req.secure?'__Host-relay-home':'relay-local-home';
      const cookie={httpOnly:true,sameSite:'strict' as const,secure:req.secure,path:'/'};
      if(req.body?.action==='pair'){
        const token=await exclusive(async()=>{
          if(!challenge||attempts<=0||Date.now()>=validUntil)return;
          attempts--;
          if(req.body.code!==challenge)return;
          challenge='';
          const value=randomBytes(32).toString('base64url');
          await store.grant(digest(value),site,new Date(Date.now()+30*86400000));
          return value;
        });
        if(!token)return error(401,'Code expired or incorrect. Request another on the hub.');
        res.cookie(name,token,{...cookie,maxAge:30*86400000});return res.json({ok:true});
      }
      const raw=req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1);
      if(!raw||raw.length>64||!await store.authorized(digest(raw),site))return error(401,'Connect this device');
      const parsed=api.safeParse(req.body);
      if(!parsed.success)return error(400,'Check the request and PIN');
      const c=parsed.data;
      if(c.action==='logout'){
        await store.revoke(digest(raw));res.clearCookie(name,cookie);return res.json({ok:true});
      }
      if(c.action==='read'){
        const frame=await actions.camera({action:'read',after:c.after}) as HomeFrame|undefined;
        const incidents=(await store.watchIncidents()).map(({evidenceRefs,...i})=>({...i,evidenceCount:evidenceRefs.length}));
        const data:HomeData={frame,incidents,watch:actions.read(),now:Date.now(),power:power.read(),emergency};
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
    setOrigin:(address:string)=>{origin=address;},
    setAlarm:(fn:typeof alarm)=>{alarm=fn;},
    async samplePower(mode:PowerMode,at=Date.now()){
      const change=power.sample(mode,at);
      if(change)await store.recordPower(change);
      return power.read().mode;
    },
  };
}
