import {personTracks,type PersonBox} from './person-tracks';
import {personLimit} from './gate';

// Optional second opinion for a weak M proposal. Neither detector receives
// feedback from this display-only path. Use a separate temporary ID space.
export function secondView(){
  const nano=personTracks();
  let history=new Map<number,number>(),previous='',last=-1;
  function clear(){nano.clear();history.clear();previous='';last=-1;}
  function update<T extends PersonBox>(bodies:T[],support:T[],shown:PersonBox[],now:number,key:string){
    if(key!==previous||now-last>600)clear();
    const current=nano.update(bodies,[],now,key);
    const next=new Map<number,number>();
    for(const b of current)next.set(b.track,(history.get(b.track)??0)+1);
    history=next;previous=key;last=now;
    const result:(T&{tentative:true;track:number})[]=[];
    const scale=(a:PersonBox,b:PersonBox)=>Math.min(a.h,b.h);
    const distance=(a:PersonBox,b:PersonBox)=>Math.hypot(a.x-b.x,a.y-b.y)/scale(a,b);
    const used=new Set<number>();
    for(const box of support){
      if(shown.length+result.length>=personLimit)break;
      if(!(box.score>=.2&&box.score<.48&&box.h>0))continue;
      if([...shown,...result].some(b=>distance(b,box)<.3))continue;
      const near=current.filter(b=>distance(b,box)<.22&&Math.abs(Math.log(b.h/box.h))<.3);
      if(near.length!==1)continue;
      const b=near[0];
      if(used.has(b.track)||history.get(b.track)!<3)continue;
      used.add(b.track);
      result.push({...box,track:-b.track,tentative:true});
    }
    return result;
  }
  return {clear,update};
}
