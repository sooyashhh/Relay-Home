import {perimeterStart,type Perimeter,type Sample,type LabAction,type Household} from '@relay/core';

function populate(sample:Sample,entering=false){
  const p=sample.perimeter!, home=sample.household!;
  const tag=(x:number,z:number,place:'outside'|'living'|'bed-east')=>({x,z,place});
  // Keep stable tracks while people move between the path, threshold and living room.
  const people:Household['residents']=[tag(6.24,1.95,'bed-east')];
  if(p.visitor==='door')people.push(tag(-.61,4.01,'outside'));
  if(p.visitor==='window')people.push(tag(-.61,5.49,'outside'));
  if(p.visitor==='inside')people.push(p.entry==='window'?tag(1.76,5.49,'living'):tag(p.extra?1.82:.89,4.02,'living'));
  if(p.extra)people.push(tag(.44,4.02,'living'));
  home.residents=people;
  home.occupants=people.filter(r=>r.place!=='outside').length;
  home.entering=entering;
}

export function startPerimeter(sample:Sample){
  sample.perimeter=perimeterStart();
  populate(sample);
}

// Only generate the next observation. Hazard evaluation has no access to commands.
export function movePerimeter(sample:Sample,action:LabAction){
  const p:Perimeter={...sample.perimeter!,doorbell:false,impact:false};
  const home:Household={...sample.household!,entering:false};
  sample.perimeter=p;sample.household=home;
  if(p.access==='verified'&&p.entry==='none'&&sample.seq-p.approvalAt>5)p.access='expired';
  const atDoor=p.visitor==='door', atWindow=p.visitor==='window';
  const open=()=>{home.doorOpen=true;p.openSince=sample.seq;};
  const close=()=>{home.doorOpen=false;p.openSince=0;p.insideRelease=false;if(p.lock!=='damaged')p.lock='secure';};
  switch(action){
    case 'approach':case 'atWindow':
      if(p.visitor!=='away')return false;
      p.visitor=action==='approach'?'door':'window';p.access='unknown';p.approvalAt=0;break;
    case 'ring':if(!atDoor||home.doorOpen)return false;p.doorbell=true;break;
    case 'verify':case 'decline':
      if(!atDoor||home.doorOpen||p.lock!=='secure')return false;
      p.access=action==='verify'?'verified':'denied';p.approvalAt=action==='verify'?sample.seq:0;break;
    case 'leave':
      if(!atDoor&&!atWindow)return false;
      p.visitor='away';p.access='unknown';p.approvalAt=0;break;
    case 'strike':if(!atDoor||home.doorOpen)return false;p.impact=true;break;
    case 'damage':if(!atDoor||home.doorOpen||p.lock==='damaged')return false;p.lock='damaged';break;
    case 'release':if(!atDoor||home.doorOpen||p.access!=='verified'||p.lock!=='secure')return false;
      p.lock='released';open();break;
    case 'insideOpen':if(home.doorOpen||p.lock!=='secure'&&p.visitor!=='inside')return false;
      if(p.lock!=='damaged')p.lock='released';
      p.insideRelease=true;open();break;
    case 'forceOpen':if(!atDoor||home.doorOpen||p.lock!=='damaged')return false;open();break;
    case 'crossDoor':if(!home.doorOpen||!atDoor)return false;p.visitor='inside';p.entry='door';break;
    case 'follow':if(!home.doorOpen||p.entry!=='door'||p.extra)return false;p.extra=true;break;
    case 'shut':if(!home.doorOpen)return false;close();break;
    case 'slide':case 'shatter':
      if(!atWindow||p.window!=='closed'||!p.contact)return false;
      p.window=action==='slide'?'open':'broken';break;
    case 'crossWindow':if(!atWindow||p.window==='closed'||!p.contact)return false;
      p.visitor='inside';p.entry='window';break;
    case 'seal':if(p.window!=='open'||!p.contact)return false;p.window='closed';break;
    case 'dropContact':if(!p.contact)return false;p.contact=false;break;
    case 'restoreContact':if(p.contact)return false;p.contact=true;break;
    case 'repair':
      if(p.visitor!=='away'||home.doorOpen||(p.lock!=='damaged'&&p.window!=='broken'))return false;
      p.lock='secure';p.window='closed';break;
    case 'exit':
      if(p.visitor!=='inside'||!home.doorOpen)return false;
      p.visitor='away';p.access='unknown';p.approvalAt=0;p.entry='none';p.extra=false;break;
    case 'hold':case 'wait':break;
    default:return false;
  }
  populate(sample,action==='crossDoor'||action==='crossWindow'||action==='follow');
  return true;
}
