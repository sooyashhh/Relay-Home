import {similarity} from './models';

type Observation={
  name:string;at:number;vec:number[];score:number;size:number;x:number;y:number;
  nose:number;mouth:number;span:number;
};

// Short rolling evidence, scoped to this camera session. Never reuse a
// previous visitor's result, and never use this path to save a profile.
export class AutomaticFamily {
  private frames:Observation[]=[];
  private waiting=0;
  private blockedUntil=0;
  clear(){
    this.frames=[];this.waiting=0;this.blockedUntil=0;
  }
  interrupt(now:number,risk=false){
    const unfinished=this.waiting>=2;
    this.frames=[];this.waiting=0;
    if(risk)this.blockedUntil=now+8000;
    return unfinished;
  }
  observe(name:string,vec:number[],p:number[],score:number,now:number){
    const dx=p[2]-p[0],dy=p[3]-p[1],size=Math.hypot(dx,dy);
    const x=(p[0]+p[2])/2,y=(p[1]+p[3])/2;
    // Express shape in eye-line coordinates so translating or rotating a
    // whole image does not by itself supply the variation being sought.
    const nose=((p[4]-x)*dx+(p[5]-y)*dy)/(size*size);
    const mouth=(((p[7]+p[9])/2-y)*dx-((p[6]+p[8])/2-x)*dy)/(size*size);
    const span=Math.hypot(p[8]-p[6],p[9]-p[7])/size;
    const prev=this.frames.at(-1);
    const invalid=now<this.blockedUntil||size<22||!p.every(Number.isFinite)||
      !Number.isFinite(score)||score>.15||score<0||Math.abs(nose)>.24||
      (prev&&(now-prev.at<420||now-prev.at>2600||prev.name!==name||
      Math.hypot(x-prev.x,y-prev.y)>.95*prev.size||size<prev.size*.68||size>prev.size*1.47))||
      this.frames.some(f=>{
        const sim=similarity(f.vec,vec);
        return !Number.isFinite(sim)||sim<.55||sim>.99995;
      });
    if(invalid){this.interrupt(now);return 'uncertain';}
    this.frames.push({name,at:now,vec,score,size,x,y,nose,mouth,span});
    if(this.frames.length>4)this.frames.shift();
    this.waiting++;
    const first=this.frames[0];
    if(this.frames.length<4)return 'pending';
    const varied=this.frames.some(f=>Math.abs(f.nose-first.nose)>=.018||
      Math.abs(f.mouth-first.mouth)>=.025||Math.abs(f.span-first.span)>=.025);
    const elapsed=now-first.at;
    if(elapsed<1800||elapsed>6000||!varied||this.frames.reduce((sum,f)=>sum+f.score,0)>.36){
      return 'uncertain';
    }
    this.waiting=0;
    return 'match';
  }
}
