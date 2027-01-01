import {entryLens} from './entry-lens';
import type {Profile} from './protection';
export const watchModes=['item','motion','door','window'] as const;
export type WatchMode=typeof watchModes[number];
export const modeNames={item:'Valuable',motion:'Entrance',door:'Door',window:'Window'} as const;
export const modeHelp={
  item:'Frame the item tightly. A lasting change triggers an alert.',
  motion:'Sustained movement in the selected area triggers an alert.',
  door:'Start with the door closed. Include both sides of the path. Watch for crossing, repeated motion and lasting changes.',
  window:'Frame the closed window and its edges. Watch for crossing, repeated motion and lasting changes.',
};
export const peopleAlerts=['personSeen','unmatched','groupSeen','replayRisk','visionLost','loitering','returnVisits','possibleFall'] as const;
export const presenceOnly=(signal:string)=>['movement','personSeen','unmatched','groupSeen','loitering','returnVisits'].includes(signal);
export const watchSignals=[...peopleAlerts,'intrusion','changed','movement','obscured','lost','doorPass','windowPass','secondPass',
  'doorChange','windowChange','disturbance','sustained','sceneShift','detailChange','repeatAttempts'] as const;
export type WatchSignal=typeof watchSignals[number];
export type WatchReading=WatchSignal|'expected'|'familySeen';
export const isEntryMode=(mode:WatchMode)=>mode==='door'||mode==='window';
export const visitorMs=30000;
export type Observation={
  version:1;eventId:string;sourceId:string;watchId:string;timestamp:string;
  sourceKind:'live'|'replay'|'simulated';type:WatchEvent['kind'];health:'available'|'interrupted'|'degraded'|'inactive';
  trackId?:number;zoneId?:string;direction?:'inward'|'outward';confidence?:number;reasonCodes:string[];
};
export type WatchIncident={
  watchId?:string;kind?:WatchEvent['kind'];createdAt?:string;sourceKind?:Observation['sourceKind'];
  reasons?:string[];relatedIncidentId?:string;
  incidentId:string;relatedEventIds:string[];severity:'high'|'fault'|'review';
  evidenceRefs:string[];deliveryAttempts:{channel:string;at:string;result:string}[];acknowledgedAt:string|null;
};
export type WatchEvent = {
  observation?:Observation;
  source?: 'laptop' | 'phone';
  at: string;
  id: string;
  mode: WatchMode;
  kind: WatchReading | 'armed' | 'disarmed' | 'interrupted' | 'recovered';
  percent: number;
};
export type WatchState = {
  response?:ResponseState;
  directional?:boolean;
  input?:'device'|'window'|'rtsp'|'wifi';
  allowUntil?:number;
  background?: boolean;
  source?: 'laptop' | 'phone';
  id: string | null;
  mode: WatchMode;
  alarm: WatchSignal | null;
  feedLost: boolean;
  events: WatchEvent[];
};
export type ResponseState={phase:'disarmed'|'armed'|'warning'|'alarm'|'acknowledged'|'recovery';
  incidentId?:string;linkedWarning?:string};
export function decide(previous:ResponseState|undefined,kind:WatchEvent['kind'],incident?:WatchIncident):ResponseState{
  if(kind==='armed')return {phase:'armed'};
  if(kind==='disarmed'||kind==='interrupted')return {phase:'disarmed'};
  const current=previous??{phase:'armed'};
  if(kind==='recovered'){
    if(current.phase==='alarm'||current.phase==='acknowledged')return {...current,linkedWarning:undefined};
    return {phase:'recovery'};
  }
  if(!incident)return current;
  if(incident.severity==='high')return {phase:'alarm',incidentId:incident.incidentId};
  if(current.phase==='alarm'||current.phase==='acknowledged'&&incident.relatedIncidentId===current.incidentId)
    return incident.relatedIncidentId===current.incidentId?{...current,linkedWarning:incident.incidentId}:current;
  return {phase:'warning',incidentId:incident.incidentId};
}
export const watchLabels: Record<WatchEvent['kind'], string> = {
  intrusion:'Person entered the protected area',
  recovered:'Camera feed restored',
  armed: 'Watch armed',
  disarmed: 'Watch disarmed',
  changed: 'Item area changed',
  movement: 'Motion in watched area',
  obscured: 'View obscured or too dark',
  lost: 'Camera feed interrupted',
  doorPass:'Motion across doorway',
  windowPass:'Motion across window',
  secondPass:'Another crossing detected',
  doorChange:'Door view changed for 5 seconds',
  windowChange:'Window view changed for 5 seconds',
  disturbance:'Repeated movement near opening',
  sustained:'Sustained movement near opening',
  sceneShift:'Camera view shifted or obstructed',
  detailChange:'Local detail changed near opening',
  expected:'Expected doorway passage',
  personSeen:'Person detected · Identity unconfirmed',
  unmatched:'Face not matched · Check the visitor',
  groupSeen:'Multiple people · Check everyone',
  familySeen:'Possible family match',
  visionLost:'Person or face analysis unavailable',
  replayRisk:'Possible photo or video replay',
  loitering:'Person lingering in camera view',
  possibleFall:'Possible fall · Check on the person',
  returnVisits:'Repeated visits within 90 seconds',
  repeatAttempts:'Repeated activity at the opening',
  interrupted: 'Watch stopped before disarming',
};

// Compare a selected region with its own baseline or the preceding frame.
// Subtract a bounded brightness shift measured outside the region. No image is sent to the watch service.
export type Zone = { x: number; y: number; width: number; height: number };
export const frameW=96, frameH=54;
export const defaultZone: Zone = {x:.275,y:.275,width:.45,height:.45};
export const wholeFrame: Zone = {x:0,y:0,width:1,height:1};
export function isWholeFrame(zone?:Zone){
  return zone?.x===0&&zone.y===0&&zone.width===1&&zone.height===1;
}

// A full view has no outside reference. Estimate global exposure from the
// median signed change. Check every cell, including all four corners.
function measureWhole(previous:Uint8Array,current:Uint8Array){
  const histogram=new Uint16Array(511),tiles=new Uint16Array(12);
  let sum=0,squares=0,changed=0,peak=0;
  for(let i=0;i<current.length;i++){
    histogram[255+current[i]-previous[i]]++;
    sum+=current[i];squares+=current[i]**2;
  }
  let median=0,remaining=current.length/2;
  while(remaining>histogram[median])remaining-=histogram[median++];
  const shift=Math.max(-42,Math.min(42,median-255));
  for(let i=0;i<current.length;i++){
    if(Math.abs(current[i]-previous[i]-shift)<=29)continue;
    const tile=Math.floor(i/(frameW*18))*4+Math.floor(i%frameW/24);
    peak=Math.max(peak,++tiles[tile]);changed++;
  }
  const mean=sum/current.length;
  return {percent:Math.round(100*changed/current.length),peak:100*peak/(24*18),
    obscured:mean<12||mean>246||squares/current.length-mean*mean<13};
}
export function measureFrame(previous:Uint8Array, current:Uint8Array, zone:Zone) {
  if (current.length!==frameW*frameH || current.length!==previous.length) throw Error('Invalid frame');
  if(isWholeFrame(zone))return measureWhole(previous,current);
  let outside=0, light=0, inside=0, mean=0, sum2=0, changed=0;
  const inZone=(i:number)=>{
    const x=(i%frameW+.5)/frameW, y=(Math.floor(i/frameW)+.5)/frameH;
    return x>=zone.x&&x<zone.x+zone.width&&y>=zone.y&&y<zone.y+zone.height;
  };
  for(let i=0;i<current.length;i++){
    if(!inZone(i)){ light+=current[i]-previous[i]; outside++; }
    else {inside++; mean+=current[i]; sum2+=current[i]**2;}
  }
  if(!inside||!outside) throw Error('Select a smaller visible area');
  const shift=Math.max(-42,Math.min(42,light/outside));
  for(let i=0;i<current.length;i++)
    if(inZone(i)&&Math.abs(current[i]-previous[i]-shift)>29)changed++;
  mean/=inside;
  return {
    percent:Math.round(100*changed/inside),
    obscured:mean<12||mean>246||sum2/inside-mean*mean<13,
  };
}

export function detector(baseline:Uint8Array, zone:Zone, mode:WatchMode,profile:Profile='Away'){
  if(mode==='door'||mode==='window')return entryLens(baseline,zone,mode,profile);
  let prior=baseline;
  let pending:WatchSignal|null=null, since=0, count=0, last=-1;
  return (frame:Uint8Array, now:number)=>{
    const m=measureFrame(mode==='item'?baseline:prior,frame,zone);
    prior=frame;
    const signal:WatchSignal|null=m.obscured?'obscured':mode==='item'?
      (m.percent>=20?'changed':null):(('peak' in m?m.peak:m.percent)>=8?'movement':null);
    if(signal!==pending||now-last>1250||now<=last){pending=signal;since=now;count=0;}
    last=now;
    count++;
    const duration=signal==='movement'?600:signal==='obscured'?1500:2500;
    return {...m,signal:count>=3&&now-since>=duration?signal:null};
  };
}
