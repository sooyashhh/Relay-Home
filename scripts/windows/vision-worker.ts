import {protect} from './sealed';
import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {detect,feature,similarity,spoofScore,unit,proposals,personBoxes,personProvider} from './models';
import {LiveCheck} from './live-check';
import {AutomaticFamily} from './automatic-family';
import {directionalDetector} from './directional-detector';
import {VisitTracker} from '../../packages/core/src/protection';
import {Posture} from '../../packages/core/src/posture';
import {watchLabels} from '../../packages/core/src/watch';
import type {WorkerRequest as VisionRequest} from './vision';
import type {VisionReply} from '../../packages/core/src/camera-sample';

const file=join(process.env.RELAY_HOME_DATA!,'family-v1.bin');
const directional=directionalDetector(process.env.RELAY_DIRECTIONAL_MODELS);
type Profiles=Map<string,number[]>;
let saved:Profiles|undefined;
async function profiles(){
  if(saved)return saved;
  let bytes:Buffer;
  try{bytes=await readFile(file);}
  catch(e){
    if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;
    return saved=new Map<string,number[]>();
  }
  const entries:[string,number[]][]=JSON.parse((await protect(bytes,false)).toString('utf8'));
  return saved=new Map(entries.map(([k,v])=>[k,unit(v)] as const));
}
async function persist(list:Profiles){
  await rm(file+'.tmp',{force:true});
  if(!list.size)await rm(file,{force:true});
  else{
    const sealed=await protect(Buffer.from(JSON.stringify([...list])),true);
    await writeFile(file+'.tmp',sealed);
    await rename(file+'.tmp',file);
  }
  saved=list;
}

const live=new LiveCheck();
const automatic=new AutomaticFamily();
let visits=new VisitTracker();
const posture=new Posture();
let fell=false;
let recent=0,previous='',session='',count=0,seen=0;
function reset(){posture.reset();fell=false;visits=new VisitTracker();live.clear();automatic.clear();recent=count=seen=0;previous=session='';}
async function edit(req:VisionRequest):Promise<VisionReply>{
  if(req.action==='clear'){await persist(new Map());reset();return {names:[]};}
  const all=new Map(await profiles());
  const name=req.name?.trim()??'';
  if(req.action==='remove'){all.delete(name);await persist(all);reset();}
  if(req.action==='add'){
    const samples=live.samples(Date.now());
    if(session!==req.session||!session.startsWith('preview-enroll-')||samples.length!==3)
      return {error:'Complete a fresh movement check before saving.'};
    if(!/^[\p{L}0-9 _-]{1,24}$/u.test(name)||[...all.keys()].some(n=>n.toLowerCase()===name.toLowerCase()))
      return {error:'Use a different nickname of up to 24 letters or digits.'};
    if(all.size>=12)return {error:'Remove a profile before saving more than 12.'};
    const vector=unit(samples[0].map((x,i)=>x+samples[1][i]+samples[2][i]));
    if([...all.values()].some(v=>similarity(v,vector)>.57))return {error:'A similar face is already saved.'};
    all.set(name,vector);await persist(all);reset();
  }
  return {names:[...all.keys()]};
}
async function scan(req:VisionRequest,positions:NonNullable<VisionReply['bodies']>,weak:NonNullable<VisionReply['support']>):Promise<VisionReply>{
  const start=Date.now(),now=req.session.startsWith('review-')?req.recordedAt??start:start;
  const rgb=typeof req.raw==='string'?Buffer.from(req.raw,'base64'):req.raw!,family=req.mode==='family';
  if(rgb.length!==416*416*4)throw Error('Invalid frame');
  if(req.session!==session||now<recent)reset();
  if(now-recent>3500){live.clear();automatic.interrupt(now);count=seen=0;previous='';}
  session=req.session;recent=now;
  const {bodies,support}=personBoxes(await proposals(rgb,false));
  for(const {x,y,h,score} of support)weak.push({x,y,h,score});
  for(const {x,y,h,score} of bodies)positions.push({x,y,h,score});
  let degraded=false;
  const faces=family?await detect(rgb,true).catch(()=>{degraded=true;return [];}):[];
  const [body]=bodies,[face]=faces;
  const aligned=!body||!face||(Math.abs(face.x-body.x)<body.w*.63&&face.y>=body.y-body.h*.6&&face.y<=body.y+body.h*.15);
  const group=bodies.length>1||faces.length>1||!aligned;
  const score=face&&!group?await spoofScore(rgb,face).catch(()=>{degraded=true;return undefined;}):undefined;
  const replay=score!==undefined&&score>=.65;
  const vec=face&&score!==undefined&&score<=.15?await feature(rgb,face).catch(()=>{degraded=true;return undefined;}):undefined;
  const enrolling=family&&req.session.startsWith('preview-enroll-')&&req.interactive;
  if(!vec||!enrolling)live.clear();
  let name='',instruction='',candidate=false,force=false,pending=false;
  let signal:VisionReply['signal']=group?'groupSeen':replay?'replayRisk':body||face?'personSeen':undefined;
  if(vec){
    const gallery=await profiles().catch(()=>{degraded=true;live.clear();return new Map<string,number[]>();});
    if(!degraded){
      if(enrolling)instruction=live.observe(vec,face.points!,now);
      else{
        const [best,second]=[...gallery].map(([alias,v])=>({alias,score:similarity(v,vec)}))
          .sort((a,b)=>b.score-a.score);
        if(!best)instruction='No family profiles on this device';
        else if(best.score<.36)signal='unmatched';
        else if(best.score>=.57&&best.score-(second?.score??-1)>=.12){
          candidate=true;
          const decision=automatic.observe(best.alias,vec,face.points!,score!,now);
          if(decision==='match'){signal='familySeen';name=best.alias;}
          else if(decision==='pending'){pending=true;instruction='Checking family match…';}
          else{instruction='Person detected · Live match uncertain';}
        }
      }
    }
  }
  if(!candidate){
    const interrupted=automatic.interrupt(now,replay);
    if(interrupted){force=true;if(!signal)signal='personSeen';}
  }
  if(Date.now()-start>6000)throw Error('Stale sample');
  fell=posture.observe(req.fallWatch===true&&!group&&!replay&&!req.session.startsWith('preview-')?body:undefined,now);
  if(pending){
    count=0;previous='';seen++;
    if(seen<4)return {detail:instruction};
    force=true;instruction='Person detected · Live match uncertain';
  }
  const key=signal+'/'+name;
  seen=signal?seen+1:0;count=previous===key?count+1:1;previous=key;
  const checking={degraded:true,detail:'Face matching unavailable · Checking for people'};
  if(!signal)return degraded?checking:{detail:'No person detected',empty:true};
  if(!force&&count<2&&signal!=='familySeen'){
    if(seen>=3&&count===1)signal='personSeen';
    else return degraded?checking:{detail:instruction||'Checking the view…',ready:live.ready(Date.now())};
  }
  seen=0;
  const detail=degraded?watchLabels[signal]+' · Face matching unavailable':
    signal==='familySeen'?req.interactive?'Possible family match · '+name:watchLabels.familySeen:
    instruction?instruction+(signal==='unmatched'?' · No profile match':''):
    signal==='personSeen'&&family&&!vec?'Live face unclear · Move closer in even light':watchLabels[signal];
  return {signal,detail,degraded,ready:!degraded&&live.ready(Date.now())};
}
async function respond(request:VisionRequest){
  try{
    const positions:NonNullable<VisionReply['bodies']>=[];
    const weak:NonNullable<VisionReply['support']>=[];
    const reply=request.action==='sample'?await scan(request,positions,weak):await edit(request);
    if(request.action==='sample'){
      reply.bodies=positions;reply.support=weak;
      reply.personBackend=personProvider().provider;
      if(request.directional){
        const wide=await directional(request.raw!,personProvider().device);
        if(wide){reply.directionalBodies=wide.bodies;reply.directionalSupport=wide.support;}
      }
    }
    if(request.action==='sample'&&!request.session.startsWith('preview-')){
      const at=request.session.startsWith('review-')?request.recordedAt??performance.now():performance.now();
      const result=visits.observe(reply.signal,!!reply.empty,at,request.profile??'Away');
      reply.extra=result.extra;
      if(fell)reply.extra.push('possibleFall');
      if(result.quiet)reply.signal=undefined;
    }
    process.send?.(reply);
  }catch{
    reset();
    process.send?.(request.action==='sample'?{signal:'visionLost',detail:watchLabels.visionLost}:
      {error:'Cannot open family profiles. Check Windows storage or clear the saved profiles.'});
  }
}
process.on('message',(message:VisionRequest)=>void respond(message));
process.on('disconnect',()=>process.exit(0));
