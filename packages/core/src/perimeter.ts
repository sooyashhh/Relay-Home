import type {Sample} from './index';

// Virtual contacts in the living room. No drill name, face identity or expected result.
export const perimeterActions=['approach','ring','verify','decline','leave','strike','damage','release',
  'forceOpen','crossDoor','follow','shut','atWindow','slide','shatter','crossWindow','seal',
  'dropContact','restoreContact','repair','exit','insideOpen','hold'] as const;
export type PerimeterAction=typeof perimeterActions[number];
export type Perimeter={
  visitor:'away'|'door'|'window'|'inside';
  access:'unknown'|'verified'|'denied'|'expired';
  approvalAt:number;
  lock:'secure'|'released'|'damaged';
  window:'closed'|'open'|'broken';
  entry:'none'|'door'|'window';
  extra:boolean;
  doorbell:boolean;
  impact:boolean;
  contact:boolean;
  openSince:number;
  insideRelease:boolean;
};
export const perimeterStart=():Perimeter=>({
  visitor:'away',access:'unknown',approvalAt:0,lock:'secure',window:'closed',entry:'none',
  extra:false,doorbell:false,impact:false,contact:true,openSince:0,insideRelease:false,
});
export type Assessment={status:'normal'|'review'|'alert';title:string;detail:string;onset:number};
export function assessPerimeter(samples:Sample[]):Assessment|undefined{
  const now=samples.at(-1),p=now?.perimeter;
  if(!now||!p)return;
  const result=(status:Assessment['status'],title:string,detail:string,onset=now.seq):Assessment=>({status,title,detail,onset});
  const open=now.household?.doorOpen;
  const strikes=samples.slice(-4).filter(s=>s.perimeter?.impact&&now.seq-s.seq<4);
  if(p.extra)return result('alert','Second person entered','Two people crossed on one approval. The second entry was not verified.');
  if(p.entry==='window')return result('alert','Window crossing','Someone crossed the living room window. Occupancy rose while the front door stayed '+(open?'open.':'closed.'));
  if(p.entry==='door'&&(p.access!=='verified'||p.lock==='damaged'))
    return result('alert',p.lock==='damaged'?'Forced entry':'Unverified entry','A person crossed the doorway '+(p.lock==='damaged'?'after lock damage.':'without a current visitor approval.'));
  if(p.window==='broken')return result('alert','Glass damage detected','The living room window reports broken glass. A crossing has not been observed.');
  if(p.lock==='damaged')return result('alert',open?'Damaged door opened':'Lock damage detected',open?'The contact opened with a damaged lock.':'The latch reports damage even though the door remains closed.');
  if(p.visitor==='door'&&strikes.length>=2)return result('alert','Repeated door impacts',strikes.length+' impacts in four seconds. '+(open?'The door is open.':'The door is still closed.'),strikes[0].seq);
  if(!p.contact)return result('alert','Window sensor offline','The window contact stopped reporting. Its position is unknown.');
  if(p.window==='open')return result('alert','Living room window opened','The window contact opened while the perimeter was armed. No crossing detected yet.');
  if(open&&p.openSince&&now.seq-p.openSince>=5)return result('alert','Door left open','The front door has stayed open for at least five seconds.',p.openSince);
  if(open&&!p.insideRelease&&p.access!=='verified')return result('alert','Unexpected door opening','The door opened without an active approval or an inside release.');
  if(p.impact)return result('review','One impact','A single vibration could be a knock. Watch for a second impact or damage.');
  if(p.entry==='door')return result('normal','Approved arrival','One person entered during the approval window. Keep the entry closed behind them.');
  if(p.visitor==='window')return result('review','Movement by the window','The window is closed. Movement outside alone does not prove entry.');
  if(p.visitor==='door'){
    if(p.access==='denied')return result('review','Access declined','The door is closed. Watch for departure or any sign of force.');
    if(p.access==='expired')return result('review','Approval expired','There has been no crossing. Confirm the visitor again before admitting them.');
    if(p.access==='verified')return result('normal','Visitor confirmed','The resident approved one person for five simulated seconds.');
    return result('review',p.doorbell?'Doorbell rang':'Visitor outside','Identity is unknown. A ring or a familiar time cannot identify a relative.');
  }
  if(open)return result('review','Opened from inside','The inside release was used. A prolonged opening will raise a warning.');
  return result('normal','Perimeter closed','Door latched, window closed and contacts reporting.');
}

export const perimeterFacts=(s:Sample)=>{
  const p=s.perimeter;
  if(!p)return '';
  return 'Door '+(s.household?.doorOpen?'open':'closed')+' · Lock '+p.lock+' · Window '+(!p.contact?'unknown':p.window)+' · '+s.household?.occupants+' inside';
};
