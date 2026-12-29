// Run in the prepared authoring environment. See deliverables/academic-29/README.md.
// Uses only the original plan and isolated test renders. No household inputs.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Presentation,PresentationFile,FileBlob} from '@oai/artifact-tool';
const base=process.cwd(),kit=path.join(process.env.SKILL_DIR,'container_tools');
const tmp=path.resolve('.relay-cache/defence-slides');
const helper=file=>import(pathToFileURL(path.join(kit,file)).href);
const {finalizePresentation,resolvePresentationFont,makeSpeakerNotesParagraphs}=await helper('artifact_tool_utils.mjs');
const {defineLayoutSlot,fillLayoutSlot}=await helper('native_layout_slots.mjs');
const family=resolvePresentationFont({fontFamily:'Arial'});
const fontPolicy={basis:'design',families:[family]};
const deck=Presentation.create({slideSize:{width:1280,height:720}});
const ink='#090E1D',lav='#AB9FF2',paper='#F5F5FA',subtle='#41475C',purple='#514287';
const frame=(left,top,width,height)=>({left,top,width,height});
const style=(pt,bold=false,color=ink)=>({fontSize:pt+'pt',typeface:family,color,bold,alignment:'left',verticalAlignment:'top',insets:0,autoFit:'none',wrap:'square'});
const master=deck.masters.add('Relay Home');
function layout(name,t,s,ts,ss){
  const l=deck.layouts.add(name);
  l.setParentLayoutId(master.id);
  return {id:l.id,title:defineLayoutSlot(l,{name:'Title',type:'title',index:0,position:t,style:ts}),
    sub:defineLayoutSlot(l,{name:'Subtitle',type:'subtitle',index:1,position:s,style:ss})};
}
const cover=layout('Opening',frame(64,172,570,108),frame(66,300,510,184),style(56,true,paper),style(29,false,lav));
const body=layout('Evidence',frame(64,40,1152,64),frame(65,114,1150,75),style(32,true),style(19,false,subtle));
let slide;
function page(title,sub,cue,source,l=body){
  slide=deck.slides.add({layoutId:l.id});slide.background.fill=l===cover?ink:paper;
  fillLayoutSlot(slide,l.title,title);fillLayoutSlot(slide,l.sub,sub);
  slide.speakerNotes.text=makeSpeakerNotesParagraphs({cues:[cue],sources:[source]});
}
function text(name,value,x,y,w,h,pt=20,bold=false,color=ink){
  const box=slide.shapes.add({name,geometry:'textbox',position:frame(x,y,w,h),fill:'none',line:{style:'solid',fill:'none',width:0}});
  box.text=value;box.text.style=style(pt,bold,color);
}
async function pic(file,x,y,w,h,alt,fit='contain'){
  const b=await fs.readFile(file);
  slide.images.add({blob:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),fit,contentType:'image/png',alt,position:frame(x,y,w,h)});
}
function grid(values,widths,y=216,rh=64){
  const table=slide.tables.add({values,columns:widths.length,rows:values.length,columnWidths:widths,left:64,top:y,width:1152,height:values.length*rh});
  table.borders.assign({style:'solid',fill:paper,width:2});
  values.forEach((r,i)=>{
    table.rows[i].height=rh;
    r.forEach((_,j)=>{
      const cell=table.getCell(i,j);
      cell.fill=i?(i%2?'#E6E2F6':'#EFEDF6'):ink;
      cell.text.style={...style(18,!i||!j,i?ink:paper),alignment:j?'right':'left',verticalAlignment:'middle',insets:12};
    });
  });
}
page('Relay Home','Smart Home Security and Emergency Alert System',
 'Begin with the entrance. Ask whether a visitor walking past the door should trigger a warning. The plan illustrates the simulated apartment.',
 'Relay Home, Engineering report, page 1. Original app plan from apps/web/src/home/night.png.',cover);
text('Programme','Electrical Engineering',66,588,515,50,19,false,paper);
await pic('apps/web/src/home/night.png',640,0,640,720,'Illustrative apartment with a hall, living area and two bedrooms','cover');

page('When should the homeowner receive an alert?',
 'The Windows hub follows a person across a boundary. The homeowner reviews the reason on a paired device',
 'Trace the three observations in the replay. A person score measures detector confidence. It does not establish identity or intent. An obscured lens needs its own warning.',
 'packages/core/src/gate.ts and ARCHITECTURE.md. Incident image from the isolated test:home browser fixture.');
text('Question','A person at the door may still be outside.',64,218,737,98,28,true,purple);
text('Decision','The homeowner draws the threshold and points the arrow inward. The hub follows the person’s feet from outside, across the line and into the protected area.',64,346,734,166,21);
text('Evidence','The replay shows an entry. No device has confirmed delivery of this test warning.',64,540,716,120,20,true);
await pic('.relay-cache/pwa/incident.png',858,185,316,492,'Replay incident with no linked snapshot and no confirmed delivery');

page('One approval covers one visitor',
 'Simulated door contacts let the examiner test a second arrival without opening a real door',
 'Run Visitor, approve one arrival, add another person, then step back. Compare a repeated impact with a crossing. Restore a lost window contact. No camera identifies a relative in this exercise.',
 'packages/core/src/perimeter.ts and perimeter-simulation.ts. Simulated apartment captured by test:exam.');
await pic('.relay-cache/exam-check/visitor.png',64,196,750,470,'Simulated second visitor following an approved arrival');
text('Prediction','What changes if a second person follows?',846,222,369,144,23,true,purple);
text('Rule','The first arrival uses the approval. The next person crosses without one, so the system flags the event for review.',846,407,367,242,19);

page('An alert can stop before it reaches a person',
 'An archived smoke drill measured separate device receipts on a virtual network',
 'Compare the device clock with the three simulated seconds from first sensor change to the detector decision. Never add those clocks. Acknowledgement leaves the watch active.',
 'evidence/rehearsal20/reconnect.json and replay.json. Device times rounded to the nearest millisecond.');
grid([['Stage','Observation','Evidence'],['Detector','Smoke rule fired','3 simulated seconds'],['Android emulator','Rendered the warning','259 ms round trip'],['Test browser','Rendered the warning','423 ms round trip'],['Human response','No household recipient','Unmeasured']],[312,430,410],208,68);
text('Receipt scope','A device receipt confirms rendering. A person must still acknowledge the incident.',64,589,1145,92,21,true,purple);

page('Phase lag changes how much power does work',
 'The virtual circuit holds the supply at 230 V RMS, the current at 5 A RMS and the frequency at 50 Hz',
 'Show the waveforms and triangle in Electrical lab. Multiply voltage and current for apparent power. Explain why zero current makes the ratio undefined.',
 'packages/core/src/electrical-lab.ts, measureCircuit. Engineering report, page 3.');
grid([['Phase lag','Active power','Reactive power','Apparent power','Power factor'],['60°','575 W','995.9 var','1,150 VA','0.50'],['0°','1,150 W','0 var','1,150 VA','1.00']],[185,220,250,260,237],199,74);
text('Relationship','Active power = RMS voltage × RMS current × cos φ',64,480,1144,80,26,true,purple);
text('Sampling','The lab averages 512 instantaneous power samples across four cycles. At 50 Hz the measurement window lasts 80 ms.',64,577,1150,94,19);

page('A short overload can clear before the trip',
 'The virtual breaker opens after 300 ms above 10 A and stays open until a safe manual reset',
 'Step twice by 100 ms and clear the fault. Reapply overload and step by 500 ms. The timer stops at 300 ms. Then introduce a sag and explain the 500 ms voltage timer.',
 'packages/core/src/electrical-lab.ts, stepBreaker. Simulation captured in test:exam. No mains connection.');
await pic('.relay-cache/exam-check/trip.png',64,196,750,470,'Virtual overload trip showing the current timer at 300 ms and a replay entry');
text('Timing question','What if the voltage has already been low for 400 ms?',848,201,368,171,22,true,purple);
text('Timing answer','The voltage timer needs only 100 ms more. A new overload needs 300 ms. The voltage fault trips first, even in one 500 ms step.',848,407,368,250,19);

page('The new preview used less CPU time',
 'Two simultaneous recorded feeds exercised the Windows camera pipeline with real CPU inference',
 'Explain that CPU time sums work across processes. Wall time increased. The last two trials imposed a 200 ms minimum response. The original delayed preview timed out before 50 observations.',
 'evidence/entry/preview-stress.csv, baseline and revised rows. Process sampling may miss short tasks.');
grid([['Replay','Aligned reads','Preview (s)','CPU (s)','Elapsed (s)'],['Original','187','45.004','160.09','97.742'],['Revised','249','45.033','117.19','106.525'],['Original with delay','9','65.010','186.81','97.026'],['Revised with delay','200','45.033','108.42','98.507']],[314,230,210,180,218],191,64);
text('Tradeoff','The revised run used 42.90 fewer CPU seconds and took 8.783 seconds longer. Each row represents one run. The delayed trials added a 200 ms minimum response time.',64,550,1152,130,20,true,purple);

page('Both detectors missed half the night crossings',
 'Two recorded streets supplied 20 reference crossings across both directions',
 'Explain the denominators. Nano found one event in recording 195, while M missed all three there. The extra observations improve the display only. Do not claim residential accuracy.',
 'evidence/entry/low-light-counts.csv and low-light-events.csv. PersonPath22 scenes 157 and 195, noncommercial research.');
grid([['Detector','Matched','Extra','Missed','Precision','Recall'],['Nano','10','9','10','52.63%','50.00%'],['M','10','11','10','47.62%','50.00%']],[228,182,164,164,220,194],204,72);
text('Observation result','Why did ten more person markers leave recall unchanged?',64,466,1152,76,24,true,purple);
text('Explanation','The second detector helped the display match 2,398 of 6,125 observations, up from 2,388. Only a confirmed track can trigger a crossing alert.',64,562,1150,114,20);

page('What would establish reliability at home?',
 'Three checks remain before the team can claim performance in a real household',
 'Close with a missed crossing. Ask the examiner which field condition to test first. A laptop charger state cannot measure a mains fault and the virtual breaker operates no physical load.',
 'deliverables/report/examiner-10-min.md, KNOWN_ISSUES.md and the residential protocol in HANDOFF.md.');
for(const [i,heading,detail] of [
  [0,'Residential entry','Mark the line and label inward crossings before revealing predictions. Count passes, closely spaced arrivals, extra alerts and misses.'],
  [1,'Phone delivery','Pair a physical phone with laptop approval. Compare locked-screen receipt, loss of Wi-Fi, reconnection and access revocation.'],
  [2,'Continuous watch','Measure gaps, recovery and resource use overnight. Check safe restart and require a fresh decision before rearming.']
]){
  text('Check '+i,heading,64,215+151*i,338,111,22,true,purple);
  text('Method '+i,detail,426,215+151*i,787,129,19);
}
const stamp=Date.now(),candidatePath=path.join(tmp,'candidate-'+stamp+'.pptx');
const finalPath=path.resolve('.relay-cache/defence-output/viva-'+stamp+'.pptx');
const tables=[4,5,7,8];
await (await PresentationFile.exportPptx(deck)).save(candidatePath);
await finalizePresentation({workspaceDir:base,candidatePath,finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,
 integrityValidatorPath:path.join(kit,'inspect_presentation_package_integrity.py'),
 layoutValidatorPath:path.join(kit,'inspect_presentation_layout_geometry.py'),
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry',...tables.flatMap(n=>['--require-native-table-slide',String(n)])],
 requiredNativeTableOwnerSlides:tables,fontPolicy,verifyArtifactToolImport:true,receiptPath:path.join(tmp,'receipt-'+stamp+'.json')});
console.log('Validated',finalPath);
const rendered=await PresentationFile.importPptx(await FileBlob.load(finalPath));
for(const [i,s] of rendered.slides.items.entries()){
  const png=await rendered.export({slide:s,format:'png',scale:1});
  await fs.writeFile(path.join(tmp,'slide-'+(i+1)+'.png'),new Uint8Array(await png.arrayBuffer()));
}
