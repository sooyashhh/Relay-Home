"""Versioned Word drafts. Run from the root with python-docx as in report.py."""
from pathlib import Path
import csv
import hashlib
import json
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement as el
from docx.oxml.ns import qn

out = Path('deliverables/session-3')
out.mkdir(parents=True, exist_ok=True)
evidence = Path('evidence/entry')
digests = {}
def read(name):
    f = evidence / (name + '.csv')
    digests[f.name] = hashlib.sha256(f.read_bytes().replace(b'\r\n', b'\n')).hexdigest()
    with f.open(encoding='utf8', newline='') as file:
        return list(csv.DictReader(file))
baseline, current = read('tracking-baseline'), read('tracking-session3')
assert len(baseline) == len(current) == 144
assert all((a['case'],a['expected'],a['input_sha256']) == (b['case'],b['expected'],b['input_sha256']) for a,b in zip(baseline,current))
def group(rows):
    tp,miss,extra = [sum(int(r[k]) for r in rows) for k in ('matched','missed','extra')]
    exact = sum(r['missed']==r['extra']=='0' for r in rows)
    return [str(tp),str(miss),str(extra),str(exact),f'{tp/(tp+extra):.1%}',f'{tp/(tp+miss):.1%}']
groups = [['Tracker','Hits','Misses','Extra','Exact','Precision','Recall'],['Prior']+group(baseline),['Revised']+group(current)]
assert groups[1][1:5]==['117','15','24','105'] and groups[2][1:5]==['120','12','12','120']
policy=[['Rule','TP','FP','FN','TN','Precision','Recall']]
for num,file in enumerate(['synthetic-policy-trials','policy-session3']):
    entries=read(file)
    assert len(entries)==360 and len({r['case'] for r in entries})==120
    for method,label in [('motion','Motion'),('person','Person'),('directional','Gate v1' if num==0 else 'Gate v2')]:
        cases=[r for r in entries if r['policy']==method]
        assert len(cases)==120
        tp,fp,fn,tn=[sum((r['entry']=='true')==a and (int(r['event_count'])>0)==b for r in cases) for a,b in [(True,True),(False,True),(True,False),(False,False)]]
        if num==0 or method=='directional':
            policy.append([label,str(tp),str(fp),str(fn),str(tn),f'{tp/(tp+fp):.1%}',f'{tp/(tp+fn):.1%}'])
assert policy[-2][1:5]==['31','10','19','60'] and policy[-1][1:5]==['33','10','17','60']
(out/'results.json').write_text(json.dumps(dict(groups=groups,policy=policy,sha256_lf=digests),indent=2)+'\n',encoding='utf8')

def start(kind,title):
    global doc
    doc=Document()
    section=doc.sections[0]
    section.page_width=Inches(8.5)
    section.page_height=Inches(11)
    section.left_margin=section.right_margin=section.top_margin=section.bottom_margin=Inches(1)
    for k,size in [('Normal',12),('Heading 1',16),('Heading 2',14),('Title',19)]:
        style=doc.styles[k]
        style.font.name='Times New Roman'
        style.font.size=Pt(size)
        style.font.color.rgb=RGBColor.from_string('16141F')
        style.font.bold=k!='Normal'
        for font in style.element.xpath('./w:rPr/w:rFonts'):
            for prop in list(font.attrib):
                if 'theme' in prop.lower():del font.attrib[prop]
        for node in style.element.xpath('./w:pPr/w:pBdr'):node.getparent().remove(node)
        style.paragraph_format.space_before=Pt(10 if k.startswith('Heading') else 0)
        style.paragraph_format.space_after=Pt(6)
        style.paragraph_format.line_spacing=1.1
    hr=section.header.paragraphs[0].add_run('RELAY HOME     /     '+kind.upper()+' DRAFT     /     DECEMBER 2026')
    hr.font.size=Pt(9)
    hr.font.color.rgb=RGBColor.from_string('544688')
    foot=section.footer.paragraphs[0]
    foot.alignment=1
    page=el('w:fldSimple')
    page.set(qn('w:instr'),'PAGE')
    foot._p.append(page)
    doc.core_properties.title=title
    doc.core_properties.author='Relay Home'
    doc.add_paragraph(title,'Title')
def section(title,new=False):
    h=doc.add_heading(title,1)
    h.paragraph_format.page_break_before=new
def p(body):doc.add_paragraph(body)
def table(rows,widths):
    t=doc.add_table(rows=len(rows),cols=len(widths))
    t.autofit=False
    t.style='Light Shading Accent 1'
    for j,w in enumerate(widths):t.columns[j].width=Inches(w)
    for i,row in enumerate(rows):
        if i==0:t.rows[0]._tr.get_or_add_trPr().append(el('w:tblHeader'))
        for j,v in enumerate(row):
            c=t.cell(i,j)
            c.width=Inches(widths[j])
            shade=el('w:shd')
            shade.set(qn('w:fill'),'343046' if i==0 else ('F0EEF6' if i%2 else 'FFFFFF'))
            c._tc.get_or_add_tcPr().append(shade)
            a=c.paragraphs[0]
            a.paragraph_format.space_before=Pt(3)
            a.paragraph_format.space_after=Pt(3)
            a.alignment=0 if j==0 else 2
            r=a.add_run(v)
            r.font.size=Pt(11)
            r.bold=i==0
            r.font.color.rgb=RGBColor.from_string('FFFFFF' if i==0 else '171521')
    doc.paragraphs[-1].paragraph_format.keep_with_next=True
def save(name):doc.save(out/(name+'.docx'))

start('Engineering report','Smart Home Security and Emergency Alert System')
p('Relay Home uses a Windows laptop to monitor an entrance and a mobile web app to review incidents. Its central question is whether a system can distinguish someone passing a doorway from someone crossing it, while keeping failures in camera visibility explicit.')
section('What the homeowner sees')
p('Home shows the current watch, video health and latest events. A homeowner can draw a line across an entrance, point its arrow into the protected area and choose a quiet or audible hub. A PIN protects disarming. Reviewing an alert leaves the watch active.')
p('An iPhone or Android browser scans a private invitation and displays a matching number. The laptop owner checks the number before granting access. A separate native Android receiver supports background notification handling. Physical handset delivery remains unverified.')
section('Where the decisions happen')
p('A recorder supplies one selected RTSP stream. FFmpeg decodes it on Windows. The same frame feeds the preview and a CPU person detector through ONNX Runtime. Relay Home follows person positions, checks direction and records incidents locally in MongoDB. A hub-owned watch continues after the browser closes.')
p('A confirmed crossing and a camera fault can coexist. The hub links a recent crossing to a visibility loss on the same source within 30 seconds. It records delivery attempts and acknowledgements separately. A camera reconnect cannot clear an intrusion.')
section('Outcome and scope')
p('Across 144 synthetic sequences the revised tracker matched 120 of 132 expected entries and generated 12 extra crossings. The earlier tracker matched 117 and generated 24 extras. These results measure decisions on scripted observations. They cannot estimate the probability of detecting a burglary in a household.')

section('Evaluating entry decisions',True)
p('Two experiments separate alert policy from track association. Neither experiment supplies images to the detector. The independent camera integration check uses one stationary public-domain image streamed over H.264. Real walking footage remains a separate requirement.')
section('Experiment 1. Which rule triggers an alert?')
p('Each rule received the same 50 positive and 70 negative scripted scenes. A positive prediction means at least one alarm. TP and TN count correctly classified entries and non-entries. FP counts unwanted alarms and FN counts missed entries.')
table(policy,[1.3,.6,.6,.6,.6,1.2,1.6])
p('Precision divides true positives by all positive predictions. Recall divides true positives by all labelled entries. The revised gate recovered two fast approaches. It still missed 17 entries and produced 10 false positives. The median trigger time was 1,330 ms and the 95th percentile was 1,770 ms from the first simulated frame among detected entries.')
section('Experiment 2. How well do tracks survive a crowd?')
p('A separate set of 12 scenarios used 12 variations each. Every before-and-after input had a matching SHA-256 digest. A hit requires an expected initial track ID to cross. The exact column counts scenes with all expected crossings and no extras. Both algorithms received the full set of detections.')
table(groups,[1.15,.55,.85,.72,.75,1.28,1.2])
p('The tracker recovered three quick entries and rejected all 12 replacements with markedly different box heights. Equally sized replacements still caused 12 extra crossings. The 12 inside-only arrivals lacked approach evidence. The two sets use different denominators and should never be pooled.')

section('Tracking, power and recovery',True)
p('The team replaced nearest-first assignment with a joint minimum-cost match. It compares predicted positions, age, displacement and the ratio of box heights. An unmatched person starts a new track. This check does not identify a person. A scale jump greater than 1.7 times breaks continuity, which can also split a genuine approach.')
p('The detector now retains up to twelve person boxes after overlap suppression. The tracker checks 180 ms outside and 220 ms inside, with a 3.5% deadband. For a quick approach, it estimates crossing time between observations after two outside samples. The threshold remains provisional.')
section('Electrical protection lab')
p('At 50 Hz, the lab samples four cycles at 128 samples per cycle, or 6,400 samples per second. RMS is the square root of the mean squared waveform. Real power is the mean of instantaneous voltage times current. Apparent power is the product of the RMS readings.')
table([['Input','Apparent power','Real power','Power factor'],['230 V, 5 A, 60°','1,150 VA','575 W','0.50'],['230 V, 0 A','0 VA','0 W','Undefined']],[1.8,1.7,1.4,1.6])
p('Above 10 A for 300 ms, the virtual breaker trips. Below 190 V or above 255 V for 500 ms it also trips. Brief transients reset the corresponding timer. Restore safe inputs and reset manually. The reference tests use an absolute tolerance of 0.00000001.')
section('Three independent signals')
p('The lab drives no physical switch. Windows reports laptop AC, battery or unknown with a three-second debounce. Video health depends on fresh camera samples. Neither a charger change nor missing video establishes why an incident happened.')
p('In the rehearsal, compare the quiet pass-by with an inward track. Then interrupt the fixture and inspect the separate fault. Finish by running the combined entry and overload drill. The lab never dispatches an alert.')

section('Homeowner setup and validation',True)
p('Before pairing, put the phone and laptop on the same trusted network. For an existing Tailscale network with HTTPS enabled, use Enable private phone access. Alternatively use the configured private HTTPS listener. Do not bypass browser certificate warnings.')
p('Choose Show QR code. Scan with the phone camera, compare the numbers and approve on the laptop within 90 seconds. Removing a device invalidates future requests. Browser access expires after 30 days. The QR test decoded the rendered pixels and verified both the blocked state and the approved state.')
section('Recorder compatibility')
p('Choose Find my cameras on the trusted adapter, select the recorder and sign in with a view-only account. Select a channel and preview it before saving. Windows protects the saved connection for the current account. Opening the saved connection after a restart still requires the user to arm it.')
p('Discovery requires a compatible ONVIF Media1 service and a reachable same-host RTSP stream. A local recorder fixture passed discovery, account verification, channel selection, H.264 preview, secure recall and deletion. Brand and firmware compatibility must be checked on each installation.')
section('Limits before deployment')
p('The automated checks covered the hub, browser and protocol boundaries. They did not verify locked phones, mobile installation, a physical recorder, power cycling or overnight delivery. Browser updates require an open app. Keep the laptop awake. A PC restart leaves cameras disarmed.')
section('Evidence and authorship')
p('The project implements tracking, gate geometry, watch decisions, receipts, the homeowner interface and the electrical model. Upstream components include FFmpeg, ONNX Runtime, YOLOX, Three.js and MongoDB. See THIRD_PARTY_NOTICES.md for attribution and TEST_RESULTS.md for commands. The accompanying results.json records the four input checksums.')
save('Engineering-report')

start('Research paper','Directional entry monitoring with a local camera hub')
section('Abstract')
p('A fixed entrance camera can detect a person without establishing an inward crossing. We evaluated a local tracker using scripted observations and a separate decoder test. Joint assignment and crossing-time interpolation increased exact outcomes from 105 to 120 of 144 scenes. Similar-sized replacements remained ambiguous. The experiment quantifies decision behavior under specified conditions and leaves field accuracy unresolved.')
section('1. Research question')
p('Can an entrance controller reduce extra crossings while preserving true entries when several people are visible? A presence trigger responds to passers-by. A directional trigger needs an observable approach, continuity across the threshold and evidence that a person stayed inside.')
section('2. System and method')
p('Relay Home runs its inference and event store on Windows. A private browser client displays the authorized preview, alarm and delivery history. The tracker represents each person by the bottom center of a detection box and its normalized height. It assigns current observations jointly to previous tracks or to unmatched slots.')
p('We compare nearest-first matching with a revised assignment that combines predicted residual distance, displacement, age and scale change. The controller requires two outside observations for interpolation. It retains the 180 ms approach and 220 ms interior confirmation windows. Identity recognition does not decide whether to clear an alarm.')
p('We generated twelve scene types with twelve deterministic perturbations each. Inputs include opposing paths, changing observation order, missed frames, different scales and new arrivals. Ground truth lists the original actor indices expected to cross. We froze the inputs and prior outcomes before implementing the revision. Equal input hashes verify paired comparisons.')
p('Each correct initial track can score once per scene. Additional events count as extras. Missing expected IDs count as misses. A scene is exact if no entry is missing and no extra event occurs.')

section('3. Results',True)
p('The experiment contained 132 expected actor crossings. Precision divides matched actors by matched plus extra events. Recall divides matched actors by expected entries.')
table(groups,[1.15,.55,.85,.72,.75,1.28,1.2])
p('The revised tracker prevented twelve scale-discontinuous replacements and recovered three fast entries. Twelve cases that omitted the approach remained undetected. All twelve same-scale replacements still generated an extra event. These cases supplied the same observable positions as an interrupted genuine approach, despite differing ground truth.')
section('4. Interpretation')
p('Changes in height can help reject an implausible continuation, but perspective and posture can change the height of a genuine subject. A directional rule cannot reconstruct an unseen entrance from an inside-only detection. The homeowner interface therefore asks the owner to keep the floor visible on both sides of the doorway.')
p('A separate 120-scene policy replay yielded 33 true positives, 10 false positives, 17 misses and 60 true negatives for the revised gate. This binary test counts scenes with any event. It cannot resolve which actor triggered an event. The two studies use different sampling units.')
section('5. Limitations and reproducibility')
p('No field footage was used. The observations are correlated variants of scripts, so the observed proportions cannot support population estimates. The study isolates association from detector recall. The stationary H.264 fixture only confirms decoder and CPU inference integration. Future work requires consented, independently labelled video and device receipt timestamps.')
p('Reproduce the studies with scripts/tracking-study.ts and scripts/run-entry-evaluation.ts. The baseline and revised CSVs reside in evidence/entry. Compare revisions 31da005 and cf63650 of the Relay Home repository. The accompanying results.json lists the input digests.')
save('Research-paper')
print('Verified data and exported two draft documents.')
