type Body={x:number;y:number;w:number;h:number};

// Advisory only. The person detector returns centre coordinates in a 416 square.
// Require a sustained, nearby low posture after two upright observations.
export class Posture {
  private last=-1;
  private upright?:Body;
  private uprightAt=-1;
  private standing=0;
  private low=-1;
  private count=0;
  reset(){
    this.last=this.low=this.uprightAt=-1;
    this.count=this.standing=0;
    this.upright=undefined;
  }
  observe(b:Body|undefined,now:number){
    if(now<=this.last||now-this.last>3000)this.reset();
    if(!b||b.w<20||b.h<20){this.reset();return false;}
    this.last=now;
    const p=this.upright;
    if(b.h>=96&&b.h>=b.w*1.55){
      this.standing=p&&Math.abs(p.x-b.x)<p.h*.5&&Math.abs(p.y-b.y)<p.h*.4?this.standing+1:1;
      this.upright={x:b.x,y:b.y,w:b.w,h:b.h};this.uprightAt=now;
      this.low=-1;this.count=0;return false;
    }
    if(!p||this.standing<2||this.low<0&&now-this.uprightAt>3000||
       Math.abs(b.x-p.x)>p.h*.78||b.y-p.y<.22*p.h||b.y-p.y>.85*p.h||
       b.w<1.22*b.h||b.w<.53*p.h||b.h>.74*p.h){
      this.reset();return false;
    }
    if(this.low<0)this.low=now;
    this.count++;
    if(this.count>=3&&now-this.low>=3000){this.reset();return true;}
    return false;
  }
}
