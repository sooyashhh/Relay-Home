import {fork,type ChildProcess} from 'node:child_process';
import {resolve} from 'node:path';
import type {VisionReply,VisionRequest} from '../../packages/core/src/camera-sample';
import {watchLabels} from '../../packages/core/src/watch';

// Keep the browser binding string-only. Trusted decoder calls can transfer
// an RGBA buffer directly to the private worker.
export type WorkerRequest=Omit<VisionRequest,'raw'>&{raw?:string|Buffer;recordedAt?:number};
export const noVision:VisionReply={signal:'visionLost',detail:watchLabels.visionLost};
export function workerDeadline(request:WorkerRequest,cold:boolean,models=process.env.RELAY_DIRECTIONAL_MODELS){
  // Only graph compilation at initial preview. Active watches retain their
  // existing watchdog and RTSP/phone still discard frames over 1200 ms old.
  return cold&&models&&request.action==='sample'&&request.directional&&
    /^preview-(network|wifi)-/.test(request.session)?15000:8000;
}
export function localVision(worker=resolve('vision.cjs')){
  let child:ChildProcess|undefined,idle:NodeJS.Timeout|undefined;
  let running=false;
  // An unhandled native failure can terminate the process before the
  // in-worker ONNX fallback runs. Stop respawning the same failing backend.
  let consecutiveExits=0,cpuOnly=false;
  function close(){
    clearTimeout(idle);
    const p=child;child=undefined;
    if(p)p.kill();
  }
  async function inspect(request:WorkerRequest):Promise<VisionReply>{
    const lost=request.action==='sample'?noVision:{error:'Family profiles unavailable. Please try again.'};
    if(running)return request.action==='sample'?{}:{error:'Wait for the current camera sample, then try again.'};
    running=true;
    clearTimeout(idle);
    try{
      const cold=!child?.connected;
      if(!child?.connected){
        const env=cpuOnly?{...process.env,RELAY_PERSON_PROVIDER:'cpu',RELAY_DIRECTIONAL_MODELS:''}:process.env;
        child=fork(worker,[],{env,serialization:'advanced',stdio:['ignore','ignore','ignore','ipc']});
        child.on('error',()=>{ /* The active request reports unavailable. */ });
      }
      const p=child;
      return await new Promise<VisionReply>(resolveReply=>{
        const timeout=setTimeout(failed,workerDeadline(request,cold,cpuOnly?'':process.env.RELAY_DIRECTIONAL_MODELS));
        let settled=false;
        function receive(reply:VisionReply){
          if(settled)return;
          settled=true;
          if(request.action==='sample'&&reply.bodies)consecutiveExits=0;
          clearTimeout(timeout);
          p.off('message',receive);p.off('exit',failed);p.off('error',failed);
          resolveReply(reply);
        }
        function failed(){
          if(settled)return;
          if(child===p){
            if(request.action==='sample'&&!cpuOnly&&process.env.RELAY_PERSON_PROVIDER?.startsWith('dml:')){
              if(++consecutiveExits>=2)cpuOnly=true;
            }
            close();
          }
          receive(lost);
        }
        p.once('message',receive);p.once('exit',failed);p.once('error',failed);
        p.send(request,error=>{if(error&&child===p)failed();});
      });
    }catch{close();return lost;}
    finally{
      running=false;
      idle=setTimeout(close,15000);idle.unref();
    }
  }
  return {inspect,close};
}

export function recordingVision(worker=resolve('vision.cjs')){
  const engine=localVision(worker);
  return {
    close:engine.close,
    inspect:({session,raw,at,profile,family,fall}:{session:string;raw:Buffer;at:number;
      profile:NonNullable<VisionRequest['profile']>;family:boolean;fall:boolean})=>
      engine.inspect({action:'sample',session,raw,recordedAt:at,profile,fallWatch:fall,mode:family?'family':'people'}),
  };
}
