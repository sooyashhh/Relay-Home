import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Presentation, PresentationFile} from '@oai/artifact-tool';
const base=process.cwd(), tmp=path.resolve('.relay-cache/viva'), kit=path.join(process.env.SKILL_DIR,'container_tools');
const helper=file=>import(pathToFileURL(path.join(kit,file)).href);
const {finalizePresentation,resolvePresentationFont,makeSpeakerNotesParagraphs,applyPresentationChartFont}=await helper('artifact_tool_utils.mjs');
const {defineLayoutSlot,fillLayoutSlot}=await helper('native_layout_slots.mjs');
const family=resolvePresentationFont({fontFamily:'Arial'});
const fontPolicy={basis:'design',families:[family]};
const data=JSON.parse(await fs.readFile('deliverables/report/results-v1.json','utf8'));
const m=data.benchmark.metrics;
const deck=Presentation.create({slideSize:{width:1280,height:720}});
const dark='#152E2B',ink='#193631',teal='#126D60',gray='#395A53',paper='#F8F8F2';
const none={style:'solid',fill:'none',width:0};
const frame=(left,top,width,height)=>({left,top,width,height});
const style=(pt,bold=false,color=ink)=>({fontSize:pt+'pt',typeface:family,color,bold,alignment:'left',verticalAlignment:'top',insets:0,autoFit:'none',wrap:'square'});
const layout=deck.layouts.add('Relay Home research');
layout.setParentLayoutId(deck.masters.add('Research').id);
const slot=(type,name,index,pos,design)=>defineLayoutSlot(layout,{name,type,index,position:pos,style:design});
const titleSlot=slot('title','Title',0,frame(62,41,1160,65),style(32,true));
const subSlot=slot('subtitle','Subtitle',1,frame(62,113,1150,70),style(19,false,gray));
let s;
const cues=[];
function text(name,words,x,y,w,h,pt=20,bold=false,c=ink){
  const t=s.shapes.add({name,geometry:'textbox',position:frame(x,y,w,h),fill:'none',line:none});
  t.text=words;t.text.style=style(pt,bold,c);return t;
}
function note(cue,source){
  const spec={cues:[cue],sources:[source]};
  s.speakerNotes.text=makeSpeakerNotesParagraphs(spec);
  cues.push(spec);
}
function page(title,sub,cue,source){
  if(/[.]$/.test(title)||/[.]$/.test(sub)) throw Error(title);
  s=deck.slides.add({layoutId:layout.id});
  s.background.fill=paper;
  fillLayoutSlot(s,titleSlot,title);
  fillLayoutSlot(s,subSlot,sub);
  note(cue,source);
}
async function pic(file,x,y,w,h){
  const b=await fs.readFile(file);
  s.images.add({blob:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),fit:'contain',contentType:'image/png',alt:path.basename(file),position:frame(x,y,w,h)});
}
const explanation=(a,b,x=817,y=222,w=390)=>{
  text('Finding',a,x,y,w,135,24,true,teal);
  text('Interpretation',b,x,y+158,w,230,20);
};
function grid(values,widths,y=208,rh=74,x=62){
  const t=s.tables.add({values,columns:widths.length,rows:values.length,columnWidths:widths,left:x,top:y,width:widths.reduce((a,b)=>a+b),height:values.length*rh});
  t.borders.assign({style:'solid',fill:paper,width:2});
  values.forEach((r,i)=>{
    t.rows[i].height=rh;
    r.forEach((_,j)=>{
      let c=t.getCell(i,j); c.fill=!i?dark:i%2?'#E0ECE6':'#EDF2ED';
      c.text.style={...style(18,!i||!j,i?ink:'#FFFFFF'),alignment:j?'right':'left',verticalAlignment:'middle',insets:8};
    });
  });
}
s=deck.slides.add();s.background.fill=dark;
text('Title','Relay Home',46,193,490,98,48,true,'#F6F5EA');
text('Subtitle','Learning household routines in a simulated home',49,318,454,200,26,false,'#BDE7D6');
text('Discipline','Electrical Engineering',49,605,448,54,17,false,'#FFFFFF');
await pic('apps/android/assets/apartment-night.png',510,0,770,720);
note('Ask whether a return at two in the morning should concern every household equally. Explain that every resident, reading and contact is fictional.','Relay Home project report, pp. 1–3. Original Three.js render from apps/android/assets/apartment-night.png.');
page('When does a return look unusual?','The examiner privately chooses one of two returns with the same path and a different hour','Invite the examiner to select a trial with seed 24. Keep the answer key private until the window closes. Ask the audience to compare the two run IDs on the resident clients.','Relay Home report, p. 3. README.md, Rehearsal. Screenshot from evidence/desktop/1366-light-normal.png.');
await pic('evidence/desktop/1366-light-normal.png',62,199,739,416);
explanation('At 18:00, the home recorded an entry on 19 of 28 days.','At 02:00, it recorded none. A rare hour prompts a review. It cannot establish theft.',842,213,360);
page('How a reading reaches both screens','The laptop controls the simulation clock and keeps the examiner’s answer key private','Point out the two separate paths. A manual scenario changes the observations, while the rules decide whether an incident exists. The two resident clients can only view it.','Relay Home report, p. 4. apps/server/src/service.ts and apps/server/src/simulation.ts.');
for(const [i,label] of ['Virtual\nhome','Sensor\nreadings','Rules and\nmodel','Run\nhistory','Web and\nAndroid'].entries()){
 const node=s.shapes.add({name:'Stage '+(i+1),geometry:'chevron',position:frame(62+232*i,232,224,84),fill:i%2?teal:dark,line:none});
 node.text=label;node.text.style={...style(17,true,'#FFFFFF'),alignment:'center',verticalAlignment:'middle',insets:0};
}
text('Entry decision','Entry timing',63,401,510,59,24,true);
text('Entry scope','The model compares observed movement with the household’s earlier routine.',63,479,510,145);
text('Hazard decision','Emergency drills',652,401,550,59,24,true);
text('Hazard scope','Explicit rules group repeated readings into one incident. Both screens show its ID.',652,479,536,145);
page('The smoke rule waits for a second high reading','Two consecutive synthetic smoke indices of at least 45 trigger one warning','Pause the smoke trial. Compare the two incident IDs, inspect the fictional family inbox and replay observations eight and nine. Emphasise that no phone call leaves the app.','Relay Home report, pp. 4 and 9. evidence/offline/replay.json and evidence/desktop/1366-dark-alert.png.');
await pic('evidence/desktop/1366-dark-alert.png',62,200,742,418);
explanation('The index rose from 45 to 56.','The first change came at 5 seconds. The rule fired at 8 seconds, after 3 simulated seconds.',850,250,354);
page('A 230 V supply delivers 1,150 W','The single-phase example uses resistive loads at 50 Hz and a power factor of 1','Show the recorded calculation for observation one. At 229 V, the equivalent resistance remains 46 ohms and total power falls to 1,140.02 W.','Relay Home report, p. 6. packages/core/src/electrical.ts and evidence/offline/replay.json.');
grid([['Branch','Current','Power'],['Living lamps','0.5 A','115 W'],['Hotplate','4.0 A','920 W'],['Bedroom lamps','0.5 A','115 W'],['Total','5.0 A','1,150 W']],[285,178,182],205,78);
text('Formula','P = V × I × PF',766,231,455,75,32,true,teal);
text('Calculation','230 × 5 × 1 = 1,150 W',766,330,453,76,25,true);
text('Assumption','The currents add directly because the three branches draw current in phase.',766,438,440,180);
page('Zero supply and missing data mean different things','The virtual fault signal distinguishes a short circuit from a scheduled supply interruption','Explain that the branch overlay shows relative load. Ambient room lighting stays visible for orientation. This exercise does not calculate transient fault currents.','Relay Home report, p. 6. evidence/android-power-short-circuit.png and tests/electrical.test.ts.');
await pic('evidence/android-power-short-circuit.png',125,176,230,512);
text('Observation','Known loss of supply',477,224,695,65,25,true,teal);
text('Interpretation','The app shows 0.00 A and 0 W. The moving marks on the power paths disappear.',477,304,687,120);
text('Unknown reading','Missing voltage reading',477,461,680,55,25,true,teal);
text('Missing data','Current and active power remain unknown until the simulator supplies another reading.',477,533,680,133);
page('The test homes never entered model training','Each home supplied 28 earlier days of calibration and 48 later entry trials','Each trial covers 20 observations. A consecutive sample, open door and occupancy increase establish an entrance. All methods use the same eligible trials.','Relay Home report, p. 7. ml/README.md, Population and controls. Frozen results-v1.json, benchmark.');
grid([['Purpose','Homes','Trials'],['Training','36','1,728'],['Validation','12','576'],['Testing','12','576']],[280,152,172],220,86);
explanation('539 of 576 test trials had enough evidence.','Missing observations excluded 37 trials, including 9 unusual returns. We kept those rows in the raw results.',731,225,464);
page('Household history reduced both kinds of error','The same 539 eligible returns included 167 unusual events and 372 ordinary events','Read each pair as counts. A false alert means a planned exception prompted a review. A miss means the detector accepted an unusual return as ordinary.','Relay Home report, p. 8. Frozen results-v1.json, benchmark.metrics.fixed and benchmark.metrics.personalized.');
const chart=s.charts.add('bar',{position:frame(51,201,719,412),categories:['False alerts','Missed returns'],series:[
{name:'Fixed clock',values:[m.fixed.fp,m.fixed.fn],fill:'#996749'},{name:'Household model',values:[m.personalized.fp,m.personalized.fn],fill:teal}],
hasLegend:true,legend:{position:'top',textStyle:{fontSize:'17pt'}},dataLabels:{showValue:true,position:'outEnd',textStyle:{fontSize:'17pt'}},xAxis:{textStyle:{fontSize:'17pt'}},yAxis:{min:0,max:140,textStyle:{fontSize:'16pt'}}});
applyPresentationChartFont(chart,{fontFamily:family});
explanation('Accuracy rose from 58.3% to 92.2%.','The household model correctly classified 497 trials. The clock rule got 314 right.',814,239,390);
page('Removing routine features changed the outcome','The reduced model flagged every eligible trial at the cutoff that maximised validation F1','Both logistic models used standardised features and independent cutoffs. The model with routine features used 0.37 and the reduced model used 0.16. This result depends on the generator and threshold objective.','Relay Home report, pp. 7–8. ml/artifacts/personalized.json and ml/artifacts/withoutRoutine.json.');
const pct=x=>(x*100).toFixed(1)+'%';
grid([['Detector','Precision','Recall','F1'],...[['Clock rule',m.fixed],['Household model',m.personalized],['Without routine features',m.withoutRoutine]].map(([name,v])=>[name,pct(v.precision),pct(v.recall),pct(v.f1)])],[465,265,222,204],192,76);
text('Interpretation','Perfect recall came with 372 false alerts. The model lost both entry frequency and living room occupancy history.',64,548,1125,115,21,true,teal);
page('The clock rule won on 23 trials','Two returns at 22:00 in the same household show why a familiar hour can mislead the model','Read the trial IDs H53-30 and H53-31. The model scores fell below 0.37 on both days. A trained model can still miss an unusual return during a familiar hour.','Relay Home paper, p. 2. ml/artifacts/predictions.csv, H53-30 and H53-31.');
grid([['Household H53','Day 30','Day 31'],['Recorded return','Unusual','Planned'],['Model score','0.035','0.031'],['Household model','Ordinary','Ordinary'],['Clock rule','Review','Review']],[360,230,230],196,80);
text('Interpretation','The clock caught the unusual return on day 30. It raised a false alert the next day.',925,238,278,365,21,true,teal);
page('Both screens acknowledged all 11 incidents','The laptop timed each round trip from dispatch to the client’s reply after rendering','The simulation clock measures detection separately. A software callback cannot establish human response time. Emphasise the slow browser trial and the small sample.','Relay Home report, p. 9. evidence/delivery.csv, all 22 rows. The three smoke repeats form part of the eleven.');
grid([['Client','Replies','Median','95th percentile'],...data.delivery.summary.map(v=>[v.display,v.all.acknowledged+'/11',v.all.medianMs.toFixed(1)+' ms',v.all.p95Ms.toFixed(1)+' ms'])],[345,190,259,362],206,80);
text('Outlier','The browser took 1,297.4 ms during kitchen fire. With 11 trials, the nearest-rank 95th percentile equals the slowest response.',64,502,1125,160,21,true,teal);
page('The local session survived internet loss','When the phone also lost the laptop, the app showed how old its last reading was','The emulator kept its local subnet while off-subnet routes were unavailable. We then interrupted its path to the laptop. After reconnection, one queued record synced once despite two more service restarts.','Relay Home report, p. 10. evidence/offline/reconnect.json, sync.json and verified.json.');
for(const [i,file] of ['android-360-dark-alert','android-360-dark-disconnected','android-replay'].entries())await pic('evidence/offline/'+file+'.png',63+i*248,183,220,489);
explanation('Android caught up from reading 9 to 11.','The app kept one incident and two fictional contacts. Replaying it added no sound record.',840,241,366);
page('What the experiment establishes','The household model improved entry classification on synthetic schedules','Invite the examiner to change the selected trial. A review never initiates a real call. Explain why validation on real homes needs consent and an independent study.','Relay Home report, p. 11. Relay Home paper, pp. 1–2. Original apartment render from apps/android/assets/apartment.png.');
await pic('apps/android/assets/apartment.png',62,183,590,465);
text('Scope','The evidence covers 12 unseen virtual households.',717,209,485,149,23,true,teal);
text('Limits','The results cannot establish physical sensor accuracy or emergency response times.',717,383,478,145);
text('Next study','A follow-up study needs consent, real households and physical handsets.',717,534,490,141,18,true);
await fs.writeFile(path.join(tmp,'cues.json'),JSON.stringify(cues));
const candidatePath=path.join(tmp,'candidate.pptx');
const raw=path.join(tmp,'raw.pptx');
await (await PresentationFile.exportPptx(deck)).save(raw);
execFileSync(process.env.RUNTIME_PYTHON,['scripts/viva-workbook.py',raw,candidatePath]);
const owner=[5,7,9,10,11];
const finalPath=path.resolve('.relay-cache','viva-final',process.argv[2]+'.pptx');
await fs.mkdir(path.dirname(finalPath),{recursive:true});
await finalizePresentation({workspaceDir:base,candidatePath,finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,
 integrityValidatorPath:path.join(kit,'inspect_presentation_package_integrity.py'),
 layoutValidatorPath:path.join(kit,'inspect_presentation_layout_geometry.py'),
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry',...owner.flatMap(n=>['--require-native-table-slide',String(n)])],
 maxTotalSlideCount:15,requiredNativeTableOwnerSlides:owner,requiredNativeChartOwnerSlides:[8],
 fontPolicy,verifyArtifactToolImport:true,receiptPath:path.join(tmp,process.argv[2]+'.json')});
console.log('Finalized',finalPath);
