import {cameraGateTracker,feet,trackingFeet,validGate,type Gate} from './gate';
import {detector,wholeFrame,visitorMs,presenceOnly,type Zone,type WatchReading} from './watch';
import type {Profile} from './protection';
import type {VisionReply} from './camera-sample';

export const checks={whole:'Whole frame motion',entry:'Inward entry',door:'Door activity',
  window:'Window activity',item:'Valuable moved',motion:'Motion in a zone'};
export type Check=keyof typeof checks;
export type ClipConfig={mode:Check;gate:Gate;zone:Zone;profile:Profile;visitor:boolean};
export type Finding={ms:number;kind:WatchReading;percent?:number;confidence?:number;track?:number};

// No dispatch, watch state, database or camera permissions. All times are video times.
export function clipWatch({mode,gate,zone,profile,visitor}:ClipConfig,start:number,w:number,h:number){
  if(mode==='entry'&&!validGate(gate))throw Error('Check the entrance line and zone.');
  const gateWatch=mode==='entry'?cameraGateTracker(gate):undefined;
  let sensor:ReturnType<typeof detector>|undefined,last=-1,alerted=false;
  const seen=new Set<WatchReading>();
  return (gray:Uint8Array,ms:number,ai?:VisionReply)=>{
    if(ms<=last||ms<start)throw Error('Recording time must advance.');
    last=ms;
    if(gateWatch&&!ai?.bodies)throw Error('Entrance analysis needs the Windows hub.');
    const events:Finding[]=[];
    function add(kind:WatchReading,percent?:number){
      if(seen.has(kind)||gateWatch&&presenceOnly(kind))return;
      seen.add(kind);
      if(kind==='doorPass'&&visitor&&!alerted&&ms-start<visitorMs)kind='expected';
      if(kind!=='expected'&&kind!=='familySeen')alerted=true;
      events.push({ms,kind,percent});
    }
    sensor??=detector(gray,mode==='whole'||gateWatch?wholeFrame:zone,
      mode==='whole'||mode==='entry'?'motion':mode,profile);
    const reading=sensor(gray,ms);
    if(reading.signal)add(reading.signal,reading.percent);
    if(ai?.degraded)add('visionLost');
    if(ai?.signal)add(ai.signal);
    for(const signal of ai?.extra??[])add(signal);
    const points=feet(ai?.bodies??[],w,h,true);
    if(gateWatch)for(const e of gateWatch(trackingFeet(points,ai?.support,w,h),ms,'nano'))
      events.push({ms,kind:'intrusion',track:e.trackId,confidence:e.confidence});
    return {events,points};
  };
}
