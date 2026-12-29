"""Author the December engineering report and research paper without touching historic editions.
Run in the prepared authoring checkout with python-docx and DOC_SKILL_DIR.
"""
from pathlib import Path
import csv, json, os, subprocess, sys
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement as E
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

out = Path('.relay-cache/academic29')
out.mkdir(parents=True, exist_ok=True)
published = Path('evidence/entry')
tool = Path(os.environ['DOC_SKILL_DIR']) / 'scripts'
def data(file):
    with (published/file).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def counts(rows, keys):
    rows = list(rows)
    return [sum(int(r[k]) for r in rows) for k in keys.split()]

def night(rows):
    return [r for r in rows if r['scene'] in ('pp157','pp195')]

def metrics(label, values):
    h,x,m = values
    return [label,f'{h:,}',f'{x:,}',f'{m:,}',f'{h/(h+x):.2%}',f'{h/(h+m):.2%}']

boxes = night(data('low-light-counts.csv'))
cross = night(data('low-light-events.csv'))
head = ['Method','Matched','Extra','Missed','Precision','Recall']
observations, events = [head],[head]
for method,view,label in [('nano','deployed','Nano'),('m','deployed','M'),('m','second','M with support')]:
    subset = [r for r in boxes if r['method']==method and r['display']==view]
    assert len(subset)==2
    observations.append(metrics(label,counts(subset,'tp fp fn')))
    if view=='deployed':
        events.append(metrics(label,counts([r for r in cross if r['method']==method],'tp fp fn')))
assert observations[3][1:]==['2,398','468','3,727','83.67%','39.15%']
assert events[1][1:4]==['10','9','10'] and events[2][1:4]==['10','11','10']
stress = data('preview-stress.csv')
cpu = [['Profile','Reads','Time (s)','CPU (s)','Wall (s)','Peak (MiB)']]
for idx,label in [(0,'Original'),(1,'First revision'),(3,'Current'),(4,'Original, delay'),(6,'Current, delay')]:
    r = stress[idx]
    cpu.append([label,r['aligned'],f"{int(r['observation_ms'])/1000:.3f}",r['cpu_s'],f"{int(r['wall_ms'])/1000:.3f}",r['peak_MiB']])
assert cpu[3][1:]==['249','45.033','117.19','106.525','1690']
assert [round(d['roundTripMs']) for d in json.loads(Path('evidence/rehearsal20/reconnect.json').read_text())['records']]==[259,423]
assert counts(data('tracking-session3.csv'),'matched missed extra')==[120,12,12]
source='https://github.com/sooyashhh/Relay-Home/blob/feature/relay-final/'
dataset='https://amazon-science.github.io/tracking-dataset/personpath22.html'
def link(p,label,url):
    node=E('w:hyperlink')
    node.set(qn('r:id'),p.part.relate_to(url, RT.HYPERLINK, is_external=True))
    r=E('w:r');pr=E('w:rPr');color=E('w:color');color.set(qn('w:val'),'443780');pr.append(color)
    u=E('w:u');u.set(qn('w:val'),'single');pr.append(u);r.append(pr)
    t=E('w:t');t.text=label;r.append(t);node.append(r);p._p.append(node)

def begin(name,title):
    global d,notes
    notes=[]
    d=Document()
    d.core_properties.title=title
    d.core_properties.author='Relay Home'
    sec=d.sections[0]
    sec.page_width=Inches(8.5);sec.page_height=Inches(11)
    sec.left_margin=sec.right_margin=sec.top_margin=sec.bottom_margin=Inches(1)
    for role,size in [('Normal',12),('Heading 1',16),('Heading 2',14),('Title',19)]:
        style=d.styles[role]
        style.font.name='Times New Roman';style.font.size=Pt(size);style.font.bold=role!='Normal'
        style.font.color.rgb=RGBColor.from_string('16141F')
        for f in style.element.xpath('./w:rPr/w:rFonts'):
            for key in list(f.attrib):
                if 'theme' in key.lower():del f.attrib[key]
        for n in style.element.xpath('./w:pPr/w:pBdr'):n.getparent().remove(n)
        para=style.paragraph_format;para.space_after=Pt(6)
        para.space_before=Pt(9 if role.startswith('Heading') else 0);para.line_spacing=1.1
    r=sec.header.paragraphs[0].add_run('RELAY HOME     /     '+name.upper()+'     /     29 DECEMBER 2026')
    r.font.size=Pt(9);r.font.color.rgb=RGBColor.from_string('574887')
    f=sec.footer.paragraphs[0];f.alignment=1
    pg=E('w:fldSimple');pg.set(qn('w:instr'),'PAGE');f._p.append(pg)
    d.add_paragraph(title,'Title')
def p(s,foot=None):
    prev=d._element.body[-2]
    para=d.add_paragraph(s)
    if prev.tag==qn('w:tbl'):para.paragraph_format.space_before=Pt(5)
    if foot:
        notes.append(foot);para.add_run('[[RH'+str(len(notes))+']]')
    return para
def h(s,new=False):
    para=d.add_heading(s,1 if new else 2)
    para.paragraph_format.page_break_before=new
def table(rows,widths):
    assert abs(sum(widths)-6.5)<.001
    t=d.add_table(rows=len(rows),cols=len(widths));t.autofit=False
    for j,w in enumerate(widths):t.columns[j].width=Inches(w)
    for i,row in enumerate(rows):
        pr=t.rows[i]._tr.get_or_add_trPr()
        if i==0:pr.append(E('w:tblHeader'))
        pr.append(E('w:cantSplit'))
        for j,v in enumerate(row):
            c=t.cell(i,j);c.width=Inches(widths[j])
            sh=E('w:shd');sh.set(qn('w:fill'),'30294E' if i==0 else ('EFEDF7' if i%2 else 'F7F7FB'))
            c._tc.get_or_add_tcPr().append(sh)
            z=c.paragraphs[0];z.alignment=2 if j and len(widths)>3 else 0
            z.paragraph_format.space_before=Pt(4);z.paragraph_format.space_after=Pt(4)
            z.paragraph_format.keep_with_next=i==0
            r=z.add_run(v);r.bold=i==0;r.font.size=Pt(11)
            if i==0:r.font.color.rgb=RGBColor.from_string('FFFFFF')
def save(name):
    f=out/(name+'.docx');d.save(f)
    for i,text in enumerate(notes,1):
        target=out/(name+'-note'+str(i)+'.docx')
        subprocess.run([sys.executable,str(tool/'insert_note.py'),str(f),'--kind','footnote','--marker','[[RH'+str(i)+']]','--text',text,'--out',str(target)],check=True,stdout=subprocess.DEVNULL)
        f.write_bytes(target.read_bytes())
    subprocess.run([sys.executable,str(tool/'footnotes_report.py'),str(f),'--require-footnotes'],check=True,stdout=subprocess.DEVNULL)
    print('Checked',f)
def refs():
    q=p('The project archive contains the ')
    link(q,'night observations',source+'evidence/entry/low-light-counts.csv')
    q.add_run(', ');link(q,'crossing times',source+'evidence/entry/low-light-events.csv')
    q.add_run(' and ');link(q,'CPU timings',source+'evidence/entry/preview-stress.csv')
    q.add_run('. ');link(q,'PersonPath22',dataset)
    q.add_run(' supplies the research recordings under CC BY-NC 4.0. The project archive excludes source frames and private home recordings.')
widths=[1.55,1,0.8,0.9,1.2,1.05]
bench='Relay Home, “Camera Preview under CPU Contention,” December 29, 2026, evidence/entry/preview-stress.csv, native and delayed trials.'
study='Relay Home, “Low Light and Residential Readiness,” December 28, 2026, protocol and count tables in evidence/entry/low-light.md.'
origin='Amazon Science and collaborators, “PersonPath22,” video sequences 157, 195, 196 and 222, CC BY-NC 4.0.'
begin('Engineering report','Smart Home Security and Emergency Alert System')
h('Relay Home and the decision to raise an alarm')
p('A camera can show a person at the door. The homeowner needs to know whether that person entered, whether the camera still has a clear view and whether anyone received the warning. Relay Home separates those questions. The prototype also lets a student test electrical protection without energizing a circuit.')
h('What runs where')
table([['Input','Processing','Evidence available'],
['Authorized camera','Windows decodes video and runs local person detection.','A track can cross an entrance line and remain inside.'],
['Homeowner browser','The approved device receives activity from the hub.','The incident records the reason, delivery history and acknowledgement.'],
['Local recording','The laptop samples video at 5 Hz. The browser applies the selected gate.','A reviewer can compare predicted crossings with independent times.'],
['Virtual circuit','The lab estimates power and advances two protection timers.','A simulated breaker records the first trip cause.']], [1.5,2.42,2.58])
h('What the team built')
p('The project integrates FFmpeg decoding and pretrained person detectors through ONNX Runtime. The team implemented frame alignment, track association, the entrance rule and the incident workflow. A shared responsive interface serves the laptop and mobile browsers. The native Android receiver supplies a separate notification route.', 'Relay Home, “Architecture,” sections on the Windows hub, mobile access boundary and implementation paths, ARCHITECTURE.md.')
h('Scope of the results')
p('The evidence covers recorded video, virtual cameras and simulated inputs. Two night street recordings yielded ten matched crossings out of twenty for each tested detector. This leaves substantial uncertainty for a home. Physical phone delivery, a residential accuracy study and an overnight watch remain open.')
h('From observation to incident',True)
p('The homeowner places a line across the threshold, points its arrow inward and marks the protected area. The tracker uses foot positions to establish an approach from outside. Crossing the line and staying inside supply the evidence for an entry. A pass along the boundary should remain quiet.')
h('A warning can precede a crossing')
p('The offline apartment demonstrates what additional contact sensors could contribute. Each step advances one simulated second. The action changes the observation, then the same rule used by the server evaluates the available history. Returning to an earlier step removes later evidence.', 'Relay Home, “Perimeter,” assessPerimeter and movePerimeter, packages/core/src/perimeter.ts and perimeter-simulation.ts.')
table([['Examiner action','Decision and reason'],
['Approve one visitor','The first arrival uses the approval. A second arrival generates a warning.'],
['Strike the door twice','One impact calls for review. Repeated impacts raise a warning even if the door is still closed.'],
['Break the window','Damage raises a warning. Crossing later adds evidence of entry.'],
['Disconnect the contact','The position becomes unknown until the contact reports again.']], [2.0,4.5])
h('Emergency response and privacy')
p('A camera incident records the triggering signal. Optional evidence remains subject to the capture policy. A service accepting a request, a device reporting receipt and a human acknowledging it represent distinct events. Acknowledging an incident leaves the watch active.')
p('In an archived smoke drill the Android emulator acknowledged rendering after 259 ms and the browser after 423 ms, rounded to the nearest millisecond. The simulated detector took three seconds from first change to decision. These are separate clocks. No household recipient or emergency service took part.', 'Relay Home, “Reconnect Drill,” evidence/rehearsal20/reconnect.json, records 1 and 2. This exercise used a virtual network and fictional contacts.')
p('The browser pairs through a short-lived invitation and laptop approval. The owner can revoke access. A local HTTPS deployment may still require certificate setup. A closed browser cannot guarantee background alerts. The Android receiver and its permissions require independent verification on a physical phone.')
h('Single-phase measurement and protection',True)
p('The electrical lab supplies sinusoidal voltage and current with adjustable frequency, RMS values and phase displacement. Each calculation uses four complete cycles with 128 samples per cycle. At 50 Hz the sample rate is 6,400 samples/s. The 512 points span 80 ms. The controls advance protection time separately.')
h('Reference calculation')
p('The root mean square of each waveform is the square root of the mean squared samples. Active power P is the mean of the sample-by-sample products. Apparent power S is the product of RMS voltage and current. For this ideal sinusoidal source, reactive power Q equals S sin φ. Positive Q represents lagging current.', 'Relay Home, “Electrical Lab,” measureCircuit and stepBreaker, packages/core/src/electrical-lab.ts. Numerical assertions in tests/electrical-lab.test.ts use a tolerance of 0.00000001.')
table([['Input at 230 V','P (W)','Q (var)','S (VA)','PF'],
['5 A at 60° lag','575.0','995.9','1,150.0','0.50'],
['5 A in phase','1,150.0','0.0','1,150.0','1.00'],
['Zero current','0.0','0.0','0.0','Undefined']], [1.8,1.2,1.1,1.15,1.25])
h('Which protection timer wins?')
p('The model trips after 500 ms below 190 V or above 255 V, or after 300 ms above 10 A. Returning to the normal band cancels an unexpired timer. After a trip the breaker stays open until the student restores safe inputs and manually resets it.')
p('Suppose an undervoltage has lasted 400 ms when a 14 A overload begins. The voltage timer needs another 100 ms. The current timer needs 300 ms. A single 500 ms command must stop both timers at the earlier voltage trip. Six timing cases agree with 1 ms stepping. An exact tie selects overcurrent.')
p('The laptop reports its own charger state. It cannot measure the home supply. All thresholds above are teaching settings for a virtual breaker. No software command switches mains power.')
h('What the tests establish',True)
p('The tracker matched 120 of 132 expected crossings in 144 scripted sequences, with 12 extra events. Scripts isolate the association rule. Public recordings add detector error and partial views. On two night street recordings, the M detector with additional display support matched 2,398 of 6,125 labelled person observations.', 'Relay Home, “Tracking Study,” evidence/entry/tracking-session3.csv, 144 trials. See also the recorded experiments in evidence/entry/low-light.md.')
h('Two simultaneous CPU replays')
p('A local RTSP publisher and an HTTPS upload client exercised independent hubs. Both ran real CPU inference. Reads count distinct displayed frames with aligned analysis. Time covers the preview segment. CPU and wall seconds cover the sampled process tree across the longer test. The delayed rows impose a 200 ms minimum worker round trip.',bench)
table(cpu,[1.52,.71,.98,1,1,1.29])
p('The revised native run produced 62 more aligned reads and used 42.90 fewer sampled CPU seconds. Elapsed time increased by 8.783 s. The original delayed test timed out before reaching 50 reads. The revision reached 50 in 13.503 s. These are individual runs under variable load.')
h('How the preview handles contention')
p('One inference runs at a time. The next request uses the latest available frame. When a new result is pending, readers can wait up to 180 ms. A marker must still match its own pixels and be no older than 500 ms. Decoder throughput and displayed frame counts remain separate.')
h('Residential evaluation')
p('Before revealing predictions, record the camera placement, protected area, visibility gaps and independently observed inward crossings. Freeze that setup. Report matches, extra events and misses. Use a new clip for any later claim after tuning.')
refs()
save('Engineering-report')
begin('Research paper draft','Nighttime entry detection with a local camera hub')
h('Abstract')
p('Can a second detector help a homeowner see weak observations at night without adding entry alarms? We evaluated a display rule on four previously unused recordings. On the two night streets, corroboration increased matched observations from 2,388 to 2,398 among 6,125 labels. Extra observations remained at 468. Both tested crossing paths matched ten of twenty reference crossings. The small display gain leaves substantial missed activity and does not establish residential reliability.')
h('1. Question and scope')
p('Relay Home separates detection, association and incident generation. A correct person marker does not by itself establish movement into a protected area. In a security interface, carrying a position onto a newer frame could also make an uncertain track appear current. We therefore evaluated the display and crossing decisions separately.')
h('2. Study design')
p('We selected PersonPath22 recordings 157 and 195 for night streets, 196 for a dusk square and 222 for a dim passage. The recordings supplied 171, 107, 60 and 70 sampled frames respectively, for 408 frames at 5 Hz. We chose the views before observing predictions and did not use them for threshold tuning. Pretraining overlap is unknown.',origin)
p('The optional GPU path runs two pretrained YOLOX person detectors, Nano and M. An uncertain M observation qualifies for an additional marker when a current strong Nano observation agrees spatially and has two recent strong predecessors. Ambiguous and duplicate associations do not qualify. The additional observations cannot trigger an incident.',study)
p('For each labelled frame, the scoring procedure matches boxes in descending confidence order at intersection over union of at least 0.5. Each reference can match once. Small subjects have scaled height at most 48 pixels. The overlap subset uses reference overlap of at least 0.1. These subsets can intersect.')
p('The reference requires a continuous labelled trajectory through the middle tenth of the image. We score each direction separately, pairing events once from 400 ms early to 1,600 ms late. The assignment maximizes matches and then minimizes absolute timing error. We pool both directions across the two streets.', 'Relay Home, “Low Light and Residential Readiness,” evidence/entry/low-light-events.csv, rows for 157 and 195. Reference and matching routines in scripts/caviar-study.ts.')
h('3. Night observations and crossing errors',True)
p('The two street recordings contain 6,125 person observations across 278 frames. A person visible across multiple frames contributes multiple observations. Precision divides matched observations by all predictions. Recall divides matches by all reference observations.')
table(observations,widths)
p('Support added nine matches in recording 157 and one in 195. Recall rose by 0.16 percentage points. The number of correct adjacent links increased from 2,027 to 2,031, with 85 wrong links in both conditions. The rule added one small-subject match among 3,288 labels and three overlap matches among 4,003 labels.')
p('The dusk control gained one match, from 299 to 300 of 1,400. The dim passage stayed at 792 matches out of 1,973. The small gains do not resolve the missed observations in these environments.')
h('Directional crossing results')
table(events,widths)
p('M matched all ten of its correct crossings in recording 157. It missed all three reference crossings in 195. Nano matched nine in 157 and one in 195. Thus the same aggregate recall conceals a difference between scenes. The display support does not enter either alarm path.')
h('4. Engineering implications and limitations')
p('The experiment supports cautious use of an uncertainty marker. It does not support automatic promotion of that marker to an alarm. Street scenes differ from household entrances. Repeated observations are correlated and the study contains only two night streets. A separate, consented household evaluation must test both directions and close pairs against labels fixed before inference.')
refs()
save('Research-paper')
