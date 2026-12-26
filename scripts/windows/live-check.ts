import {randomInt} from 'node:crypto';
import {similarity} from './models';

const prompts=['Turn slightly to your left','Turn slightly to your right',
  'Tilt toward your left shoulder','Tilt toward your right shoulder'];
const start='Look straight at the camera';
type Anchor={vec:number[];x:number;y:number;size:number;yaw:number;roll:number};

// One local, ephemeral sequence per continuous face. Neither the UI nor the
// alert link supplies a verdict. Landmark ratios ignore whole-frame translation.
export class LiveCheck {
  private anchor?:Anchor;
  private steps:number[]=[];
  private at=0;
  private back=false;
  private deadline=0;
  private started=0;
  private last=0;
  private until=0;
  private centre:number[][]=[];
  clear(){
    this.anchor=undefined;this.steps=[];this.centre=[];
    this.at=this.last=this.started=this.deadline=this.until=0;this.back=false;
  }
  ready(now:number){
    return this.centre.length===3&&this.until>now&&now>=this.last&&now-this.last<=2600;
  }
  samples(now:number){return this.ready(now)?this.centre:[];}
  observe(vec:number[],p:number[],now:number){
    const dx=p[2]-p[0],dy=p[3]-p[1],size=Math.hypot(dx,dy);
    const x=(p[0]+p[2])/2,y=(p[1]+p[3])/2;
    const yaw=((p[4]-x)*dx+(p[5]-y)*dy)/(size*size),roll=Math.atan2(dy,dx);
    const neutral=Math.abs(yaw)<.115&&Math.abs(roll)<.14;
    const a=this.anchor;
    if(![size,x,y,yaw,roll].every(Number.isFinite)||size<19){
      this.clear();return start;
    }
    if(a&&(now<this.last||now-this.last>3500||similarity(vec,a.vec)<.48||
      size<a.size*.58||size>a.size*1.65||Math.hypot(x-a.x,y-a.y)>a.size*1.6||
      (this.until?now>=this.until:now>this.deadline||now-this.started>45000))){
      this.clear();return 'Check restarted · '+start;
    }
    if(!a){
      if(!neutral)return start;
      const pool=[0,1,2,3];
      this.steps=Array.from({length:3},()=>pool.splice(randomInt(pool.length),1)[0]);
      this.anchor={vec,x,y,size,yaw,roll};
      this.started=this.last=now;this.deadline=now+8500;
      return this.prompt();
    }
    if(now-this.last<420)return this.prompt();
    this.last=now;
    const turn=yaw-a.yaw,tilt=roll-a.roll;
    const centred=neutral&&Math.abs(turn)<.07&&Math.abs(tilt)<.10;
    if(this.until){
      if(!centred||this.centre.some(s=>similarity(s,vec)<.52)){
        this.clear();return 'Check restarted · '+start;
      }
      this.centre=[...this.centre.slice(-2),vec];
      return this.prompt();
    }
    if(this.back){
      if(centred){
        this.back=false;this.at++;this.deadline=now+8500;
        if(this.at===3){this.until=now+15000;this.centre=[vec];}
      }
    }else{
      const move=Math.abs(turn)>=.12&&Math.abs(tilt)<.17?(turn>0?0:1):
        Math.abs(tilt)>=.20&&Math.abs(turn)<.11?(tilt>0?2:3):-1;
      if(move===this.steps[this.at]){this.back=true;this.deadline=now+8500;}
      else if(move!==-1){this.clear();return 'Different movement · '+start;}
    }
    return this.prompt();
  }
  private prompt(){
    if(this.until)return this.centre.length<3?'Hold still · Finishing check':'Movement check complete';
    return (this.at+1)+'/3 · '+(this.back?'Look straight again':prompts[this.steps[this.at]]);
  }
}
