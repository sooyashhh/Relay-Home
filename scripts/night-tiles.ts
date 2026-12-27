// Development only. Merge secondary crops without removing any full-view boxes.
import {overlaps,type Box} from './windows/models';

export const tileSize=234;
export const offsets=[0,416-tileSize] as const;
export function mergeCrops(full:Box[],crops:Box[][]){
  if(crops.length!==2)throw Error('Expected exactly two crops');
  const scale=tileSize/416,kept=full.slice();
  const candidates=crops.flatMap((boxes,i)=>boxes.flatMap(b=>{
    const x=b.x*scale+offsets[i],w=b.w*scale;
    // Divide ownership at the midpoint, discarding partial interior-edge boxes.
    if(b.score<.5||!Number.isFinite(b.score)||![b.x,b.y,b.w,b.h].every(Number.isFinite)||
      b.w<=0||b.h<=0||x<0||x>416||b.y<0||b.y>416)return [];
    if(i===0?(x>=208||x+w/2>=tileSize):(x<208||x-w/2<=offsets[1]))return [];
    return [{x,y:b.y*scale,w,h:b.h*scale,score:b.score}];
  }));
  for(const b of candidates.sort((a,b)=>b.score-a.score)){
    if(kept.length>=32)break;
    if(!kept.some(a=>overlaps(a,b)))kept.push(b);
  }
  return kept;
}
