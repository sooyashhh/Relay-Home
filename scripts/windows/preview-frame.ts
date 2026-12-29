// One completed result only. Never attach a foot position to later pixels.
// The decode clock and alarm path are independent of viewer reads.
export type Bitmap = {seq:number;at:number;image:Buffer};
export function previewFrame(latest:Bitmap, completed:Bitmap|undefined, now:number, after=0){
  if(completed&&completed.seq<=latest.seq&&completed.seq>=after&&
     completed.at<=latest.at&&completed.at<=now&&now-completed.at<=500){
    return completed;
  }
  return latest;
}

// A decoder may freeze on the same serial as the last result. Serial
// equality alone cannot make expired positions safe to draw.
export function matchesAnalysis(frame:Bitmap|undefined, analysis:Bitmap|undefined, now:number){
  return !!frame&&frame===analysis&&now>=frame.at&&now-frame.at<=500;
}

// All concurrent reads of one camera share one bounded wait. The
// decoder, watch pulses and worker never wait for the viewer.
export function previewSignal(){
  let wake:(()=>void)|undefined;
  let pending:Promise<void>|undefined;
  function release(){wake?.();}
  function wait(){
    return pending??=new Promise<void>(resolve=>{
      const timer=setTimeout(release,180);
      wake=()=>{clearTimeout(timer);pending=undefined;wake=undefined;resolve();};
    });
  }
  return {release,wait};
}
