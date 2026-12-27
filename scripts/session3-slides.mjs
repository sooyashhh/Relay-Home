import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Presentation,PresentationFile} from '@oai/artifact-tool';
const base=process.cwd(),kit=path.join(process.env.SKILL_DIR,'container_tools'),tmp=path.resolve('.relay-cache/s3slides');
const helper=file=>import(pathToFileURL(path.join(kit,file)).href);
const {finalizePresentation,resolvePresentationFont,makeSpeakerNotesParagraphs}=await helper('artifact_tool_utils.mjs');
const {defineLayoutSlot,fillLayoutSlot}=await helper('native_layout_slots.mjs');
const family=resolvePresentationFont({fontFamily:'Arial'});
const fontPolicy={basis:'design',families:[family]};
const dest=path.resolve('deliverables/session-3');
const data=JSON.parse(await fs.readFile(path.join(dest,'results.json'),'utf8'));
const deck=Presentation.create({slideSize:{width:1280,height:720}});
const ink='#201E29',lav='#B7ABFC',violet='#554598',white='#F9F8FC',grey='#554F64',dark='#1C1B20';
const frame=(left,top,width,height)=>({left,top,width,height});
const style=(pt,bold=false,color=ink)=>({fontSize:pt+'pt',typeface:family,color,bold,alignment:'left',verticalAlignment:'top',insets:0,autoFit:'none',wrap:'square'});
const layout=deck.layouts.add('Relay Home study');
layout.setParentLayoutId(deck.masters.add('Homeowner security').id);
const title=defineLayoutSlot(layout,{name:'Title',type:'title',index:0,position:frame(62,42,1160,65),style:style(31,true)});
const sub=defineLayoutSlot(layout,{name:'Subtitle',type:'subtitle',index:1,position:frame(63,118,1150,70),style:style(19,false,grey)});
let slide;
function text(name,value,x,y,w,h,pt=20,bold=false,color=ink){
  const box=slide.shapes.add({name,geometry:'textbox',position:frame(x,y,w,h),fill:'none',line:{style:'solid',fill:'none',width:0}});
  box.text=value;box.text.style=style(pt,bold,color);
}
function note(cue,source){slide.speakerNotes.text=makeSpeakerNotesParagraphs({cues:[cue],sources:[source]});}
function page(t,s,cue,source){
  slide=deck.slides.add({layoutId:layout.id});slide.background.fill=white;
  fillLayoutSlot(slide,title,t);fillLayoutSlot(slide,sub,s.replace(/\.$/,''));note(cue,source);
}
async function pic(file,x,y,w,h,alt){
  const b=await fs.readFile('.relay-cache/'+file+'.png');
  slide.images.add({blob:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),fit:'contain',contentType:'image/png',alt,position:frame(x,y,w,h)});
}
function grid(values,y,rh){
  const widths=[215,120,144,138,141,195,196];
  const table=slide.tables.add({values,columns:7,rows:values.length,columnWidths:widths,left:62,top:y,width:1149,height:values.length*rh});
  table.borders.assign({style:'solid',fill:white,width:2});
  values.forEach((r,i)=>{
    table.rows[i].height=rh;
    r.forEach((_,j)=>{
      const c=table.getCell(i,j);c.fill=!i?dark:i%2?'#EAE6F8':'#EFEDF4';
      c.text.style={...style(18,!i||!j,i?ink:white),alignment:j?'right':'left',verticalAlignment:'middle',insets:10};
    });
  });
}
slide=deck.slides.add();slide.background.fill=dark;
text('Title','Relay Home',64,171,755,112,58,true,white);
text('Subtitle','Smart Home Security and Emergency Alert System',68,307,670,175,31,false,lav);
text('Project stage','Electrical Engineering research draft',68,591,679,55,18,false,white);
await pic('pwa/mobile',853,55,282,610,'Homeowner app with a recorded test incident');
note('Introduce the single entrance watch. Explain the distinction between a recorded replay and a live camera.','Relay Home, Engineering report, page 1. Home screen from test:home.');
page('Which movements deserve an alert?','A person can walk past the door, leave the house or step inside.', 'Show the marked line. Ask which direction is inward before showing the next observation.','Project gate.ts and scripts/rtsp-check.ts. H.264 still and local CPU inference.');
await pic('rtsp27/home-camera-wide',62,196,610,465,'Controlled RTSP fixture with a marked gate');
text('Gate decision','An inward track must cross the marked line and stay inside.',730,222,477,162,25,true,violet);
text('Camera scope','The Windows hub follows foot positions. A lost camera raises a separate fault. The preview shows a stationary test image.',730,418,475,230,20);
page('The homeowner approves each QR request','The phone scans a 90-second invitation and the laptop shows a matching number.', 'Demonstrate the two screens without projecting a live QR code. Explain that HTTPS must be available first.','BrowserAccess.tsx, homeowner.ts and the test:qr browser check. Device screenshots show fixtures.');
await pic('rtsp27/setup',68,195,218,472,'Recorder discovery with a test interface');
await pic('pwa/connect',328,195,218,472,'Browser pairing fallback on the phone');
text('Approval','The laptop owner checks the number before allowing access.',617,217,580,144,24,true,violet);
text('Device control','Access survives a restart. The owner can remove one phone without disconnecting the others.',617,377,567,132,20);
text('Camera setup','A compatible recorder lists its channels. Preview one before saving it to the Windows account.',617,528,570,150,18);
page('The gate reduced unwanted alerts','In 120 scripted scenes, the revised rule missed 17 entries and raised 10 false alarms.', 'Define the 50 entry cases and 70 non-entry cases. Every positive prediction means at least one event. TP and TN are correct decisions. FP and FN are false alarms and misses.','evidence/entry/policy-session3.csv and synthetic-policy-trials.csv. Engineering report, page 2.');
grid(data.policy,204,66);
text('Interpretation','The revised tracker recovered two fast entries. A person first seen inside still lacks a visible approach.',62,573,1139,110,21,true,violet);
page('Extra crossings fell from 24 to 12','Both trackers received the same 144 synthetic sequences with 132 expected entries.', 'Each expected starting track may score once. Exact means no missed actor and no extra event. The samples are correlated variants and do not establish household rates.','evidence/entry/tracking-baseline.csv and tracking-session3.csv. scripts/tracking-study.ts.');
grid(data.groups,206,77);
text('Exact scenes','The revised tracker matched every expected crossing without extras in 120 scenes, up from 105.',63,490,1142,92,22,true,violet);
text('Unresolved cases','All twelve similar-sized replacements still triggered an extra crossing.',63,606,1145,72,19);
page('The lab separates three kinds of failure','A virtual overload, a laptop charger change and lost video need different responses.', 'Apply a 14 A load for 100 ms. Restore normal load, run the combined drill, restore again and reset. No real breaker or recipient is involved.','Electrical-lab.ts and tests/electrical-lab.test.ts. Screenshot from test:home.');
await pic('pwa/lab-wide',55,197,675,467,'Sampled electrical test with an isolated simulated intrusion');
text('Reference','At 230 V and 5 A with 60° lag, the load draws 575 W.',765,220,440,160,24,true,violet);
text('Breaker','The model samples 6,400 times per second at 50 Hz. Current above 10 A for 300 ms trips the virtual breaker.',765,403,441,219,19);
page('What remains before household use?','The software checks passed on Windows. Physical rollout still needs a supervised trial.', 'End by explaining the limits of fixtures. Keep pairing, recipient checks and extended monitoring for an owner-approved trial.','TEST_RESULTS.md, KNOWN_ISSUES.md and evidence/entry/examiner.md.');
text('Detection','People crossing together',65,212,500,63,24,true,violet);
text('Test design','Film separate, consented approaches and exits. Include low light, a blocked view and people replacing one another near the line.',65,300,511,250,21);
text('Receiver','Phone and hub continuity',667,212,538,63,24,true,violet);
text('Field checks','Pair an actual handset. Check locked-screen alerts, loss of Wi-Fi and an overnight watch. Verify that a laptop restart leaves cameras disarmed.',667,300,527,250,21);
text('Safety boundary','A track records movement. It cannot establish identity or intent.',65,596,1150,74,23,true);
const candidatePath=path.join(tmp,'draft.pptx'),finalPath=path.join(dest,'Relay-Home-viva.pptx');
await (await PresentationFile.exportPptx(deck)).save(candidatePath);
await finalizePresentation({workspaceDir:base,candidatePath,finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,
 integrityValidatorPath:path.join(kit,'inspect_presentation_package_integrity.py'),
 layoutValidatorPath:path.join(kit,'inspect_presentation_layout_geometry.py'),
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--require-native-table-slide','4','--require-native-table-slide','5'],
 requiredNativeTableOwnerSlides:[4,5],fontPolicy,verifyArtifactToolImport:true,receiptPath:path.join(tmp,'receipt.json')});
console.log('Validated',finalPath);
