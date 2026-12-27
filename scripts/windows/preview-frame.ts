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
