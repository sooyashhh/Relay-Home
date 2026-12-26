"""Build from the project root with python-docx 1.2.0 and Pillow 13.0.0."""
from pathlib import Path
import csv, hashlib, json
from io import BytesIO
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement as el
from docx.oxml.ns import qn
from docx.opc.part import XmlPart
from docx.opc.packuri import PackURI
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from PIL import Image, ImageDraw, ImageFont

out = Path('deliverables/report')
frozen = json.loads((out/'results-v1.json').read_text('utf8'))
for path, digest in frozen['sources'].items():
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError('Evidence changed: '+path)
b = frozen['benchmark']
m = b['metrics']
timing = frozen['delivery']
smoke = frozen['offline']['reconnect']
cases = {r['id']:r for r in csv.DictReader(open('ml/artifacts/predictions.csv',encoding='utf8'))}
d = Document()
section = d.sections[0]
section.page_width, section.page_height = Inches(8.5), Inches(11)
section.left_margin = section.right_margin = section.top_margin = section.bottom_margin = Inches(1)
d.core_properties.title = 'Relay Home — Final-year Electrical Engineering project'
d.core_properties.author = 'Relay Home project team'
for name,size in [('Normal',12),('Title',19),('Heading 1',16),('Heading 2',13),('Caption',10),('Footer',10)]:
    s = d.styles[name]
    s.font.name = 'Times New Roman'
    s.font.size = Pt(size)
    s.font.color.rgb = RGBColor(0,0,0)
    s.font.bold = name.startswith('Heading') or name=='Title'
    s.font.italic = False
    for font in s.element.xpath('./w:rPr/w:rFonts'):
        for k in list(font.attrib):
            if 'theme' in k.lower(): del font.attrib[k]
    for border in s.element.xpath('./w:pPr/w:pBdr'):
        border.getparent().remove(border)
    fmt = s.paragraph_format
    fmt.space_before = Pt(7 if name=='Heading 2' else 0)
    fmt.space_after = Pt(6)
    fmt.line_spacing = 1.1

def tag(node, name, **attrs):
    child = el('w:'+name)
    for key, value in attrs.items(): child.set(qn('w:'+key),str(value))
    node.append(child)
    return child

footer = section.footer.paragraphs[0]
footer.alignment = 1
tag(footer._p, 'fldSimple',instr='PAGE')
def p(text='',style='Normal'):
    par = d.add_paragraph(text,style)
    previous = par._p.getprevious()
    if previous is not None and previous.tag == qn('w:tbl'):
        par.paragraph_format.space_before = Pt(6)
    return par

def chapter(text):
    h = d.add_heading(text,1)
    h.paragraph_format.page_break_before = True

def sub(text):
    d.add_heading(text,2)

def centered(text, style='Normal'):
    par = p(text, style)
    par.alignment = 1
    return par

def grid(rows, widths, numbers=()):
    t = d.add_table(rows=0, cols=len(widths))
    t.autofit = False
    for col, width in zip(t.columns,widths): col.width=Inches(width)
    borders = tag(t._tbl.tblPr,'tblBorders')
    for edge in ['top','bottom','left','right','insideH','insideV']:
        tag(borders,edge,val='single',sz=5,color='D3DADB')
    for i, row in enumerate(rows):
        tr = t.add_row()
        if not i: tag(tr._tr.get_or_add_trPr(),'tblHeader')
        for j,(c, value) in enumerate(zip(tr.cells,row)):
            c.width=Inches(widths[j])
            if not i: tag(c._tc.get_or_add_tcPr(),'shd',fill='DFE9E8')
            par = c.paragraphs[0]
            par.paragraph_format.space_before=Pt(4)
            par.paragraph_format.space_after=Pt(4)
            par.paragraph_format.line_spacing=1.05
            if j in numbers: par.alignment=2
            run=par.add_run(str(value))
            run.font.size=Pt(11)
            run.bold=not i
    return t

def fig(path,width,label):
    para = centered('')
    para.paragraph_format.keep_with_next = True
    image = para.add_run().add_picture(str(path) if isinstance(path,Path) else path,width=Inches(width))
    image._inline.docPr.set('descr',label)
    centered(label,'Caption')

refs = [
 ('Diane J. Cook et al.', 'CASAS: A Smart Home in a Box', 'Computer 46, no. 7 (2013), abstract', 'https://pubmed.ncbi.nlm.nih.gov/24415794/'),
 ('Tim van Kasteren et al.', 'Accurate Activity Recognition in a Home Setting', 'UbiComp 2008, 1–9, abstract', 'https://research.utwente.nl/en/publications/accurate-activity-recognition-in-a-home-setting/'),
 ('Fabian Pedregosa et al.', 'Scikit-learn: Machine Learning in Python', 'Journal of Machine Learning Research 12 (2011), 2825–30', 'https://www.jmlr.org/papers/v12/pedregosa11a.html'),
]
root = el('w:footnotes')
part = XmlPart(PackURI('/word/footnotes.xml'),'application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml',root,d.part.package)
d.part.relate_to(part, RT.FOOTNOTES)
for n,k in [(-1,'separator'),(0,'continuationSeparator')]:
    tag(tag(tag(tag(root,'footnote',id=n,type=k),'p'),'r'),k)

def cite(para, n):
    ref=para.add_run()
    ref.font.superscript=True
    tag(ref._r,'footnoteReference',id=n)
    author,title,locator,url=refs[n-1]
    note=tag(tag(root,'footnote',id=n),'p')
    tag(tag(note,'pPr'),'spacing',after=40,line=220,lineRule='auto')
    def run(parent,text='',sup=False):
        r=tag(parent,'r')
        pr=tag(r,'rPr')
        tag(pr,'rFonts',ascii='Times New Roman',hAnsi='Times New Roman')
        tag(pr,'sz',val=20)
        if sup:
            tag(pr,'vertAlign',val='superscript')
            tag(r,'footnoteRef')
        else:
            t=tag(r,'t')
            t.set(qn('xml:space'),'preserve')
            t.text=text
    run(note,sup=True)
    run(note,' '+author+', “')
    link=tag(note,'hyperlink')
    link.set(qn('r:id'),part.relate_to(url,RT.HYPERLINK,is_external=True))
    run(link,title)
    run(note,',” '+locator+'.')

centered('DEPARTMENT OF ELECTRICAL ENGINEERING').paragraph_format.space_before=Pt(20)
centered('[College name], Nashik, Maharashtra')
centered('Relay Home','Title').paragraph_format.space_before=Pt(28)
centered('AI-Based Smart Home Security and Emergency Monitoring Using Household Routine Learning and Virtual Sensor Simulation','Heading 1')
centered('Final-year project report for academic review')
fig('apps/android/assets/apartment.png',3.4,'The simulated two-bedroom apartment viewed from above')
centered('[Student names and roll numbers]')
centered('Project guide   [Name and designation]')
centered('Academic year   [Year]       Submission date   [Date]')
centered('Institutional formatting and approval are pending.','Caption')

chapter('Abstract')
p(f'Can a household’s own history help distinguish a familiar return from an unusual one? We tested a fixed clock rule and a logistic regression model on the same observations from {b["subjects"]["test"]} previously unseen synthetic households. Of {b["windows"]["test"]} trials, {b["eligible"]} had sufficient evidence. The household model classified {m["personalized"]["accuracy"]:.1%} correctly and the clock rule classified {m["fixed"]["accuracy"]:.1%} correctly. The model still raised 23 false alerts and missed 19 unusual entries.')
p('A separate experiment measured how quickly two foreground clients acknowledged simulated emergencies. Across 11 paired trials, the median server round trip was 82.7 ms for the Android emulator and 19.0 ms for Chrome. The longest browser delay was 1,297.4 ms. Both clients ran on the server laptop. These measurements describe software delivery under emulation.')
p('A rare return prompts a review. Explicit observations such as a sustained high branch current or rising smoke index trigger the emergency rules. The system operates entirely on fictional data, so the results establish neither physical sensing performance nor suitability for emergency dispatch.')
sub('Report guide')
grid([['Chapter','Subject'],['1','Problem, objectives and prior work'],['2','Architecture and resident interfaces'],['3','Sensor simulation and matched controls'],['4','Single-phase electrical model'],['5','Household learning and evaluation design'],['6','Held-out results and error analysis'],['7','Detection and delivery timing'],['8','Offline operation and verification'],['9','Limitations, conclusions and future work'],['Appendix','References, evidence and sign-off']], [1.2,5.3])

chapter('1   Problem, objectives and prior work')
sub('Why repeat the same event?')
p('A door opening at 02:00 can be routine for a night-shift worker. A fixed night rule has no way to distinguish that household from another where everyone routinely returns in the evening. Repeated physical trials would also change the path, timing and sensor response. A virtual home lets an examiner hold those observations constant while changing only the hour.')
p('The project asks two separate questions. First, how many unusual entries can a household-specific detector recognise on new households, and what errors does it make? Second, once a simulated hazard becomes observable, how long does detection take and how long does each resident client take to acknowledge the alert?')
sub('What earlier systems establish')
cite(p('Cook and colleagues described CASAS as a lightweight home installation that supports analysis of resident activity.'),1)
p('A physical installation captures how occupants actually use a space. Our simulator trades that realism for repeatability. It records the position and occupancy evidence that an examiner can reconstruct later without collecting data from a real family.')
cite(p('Van Kasteren and colleagues reported 28 days of annotated home sensor data and evaluated hidden Markov models and conditional random fields for activity recognition.'),2)
p('Our narrower outcome is one unusual-return decision per trial. A classifier that labels every second of an activity solves a different problem, so comparing those published accuracies directly with our trial accuracy would be misleading.')
sub('Design objectives')
p('The same measurements must reach both detectors. A viewer must be unable to cause an event. Replay must show only evidence available at the selected time. Finally, a local rehearsal must continue when the internet route disappears, provided that clients can still reach the laptop.')

chapter('2   Architecture and resident interfaces')
p('A Node.js process owns the simulation clock and writes each run to MongoDB. The examiner signs in separately, privately chooses a trial and starts it. A one-use code pairs each resident screen. The service checks roles on HTTP and Socket.IO commands and restricts the answer key to the examiner.')
fig('evidence/desktop/1366-dark-alert.png',6.45,'Figure 1. The paused smoke trial keeps the kitchen, readings and warning visible together.')
sub('From an observation to a displayed incident')
grid([['Stage','What crosses the boundary'],['Simulator','A seeded path and virtual environment produce a numbered sample with units and a simulation timestamp.'],['Decision','Rules read the evidence prefix. The entry classifier uses an allowlist of seven features. The trial name and answer key stay private.'],['Persistence','One incident ID links evidence, fictional contacts and recovery. The laptop saves the run before publishing the snapshot.'],['Display','The browser draws a Three.js scene. Android uses the same overhead camera image with native room targets and moving figures. Each client can return a render acknowledgement.']], [1.4,5.1])


chapter('3   Sensor simulation and matched controls')
p('The ordinary household follows a seeded weekday or weekend schedule. Two simulated residents move through door openings on a room graph. The home reports door state, room occupancy, item presence, activity, kitchen readings and circuit quantities. A manually selected drill begins with five ordinary observations. A complete run contains 20 observations at one-second intervals, starting at zero seconds.')
sub('Observable conditions')
grid([['Drill','Evidence used by the rule','Benign control'],
['Smoke','Two consecutive smoke indices at or above 45.','Ordinary cooking'],
['Fire','The smoke pattern occurs with two temperatures of at least 48 °C.','Ordinary cooking'],
['LPG rise','Three consecutive gas indices at or above 45.','Stable gas'],
['Possible intrusion','An entry increases occupancy, then the item remains absent for three readings.','Routine item move'],
['Voltage swing','Three consecutive energised readings outside 207–253 V.','Ordinary voltage'],
['Overload','The kitchen branch exceeds both 10 A and 2,300 W for three readings.','Brief increase'],
['Short circuit','An explicit virtual fault indication accompanies supply interruption.','Scheduled outage'],
['Distress','A simulated distress signal appears. Quiet rest alone produces no incident.','Scheduled rest'],
['Possible fall','Upright movement changes to a horizontal posture followed by three still readings.','Sitting down']], [1.35,3.7,1.45])
sub('Noise and uncertainty')
p('The synthetic background adds up to three index points to smoke and LPG baselines of 8 and 6, respectively. The temperature starts near 26 °C with up to 0.6 °C variation. These thresholds are teaching assumptions. No smoke concentration, gas concentration or medical diagnosis is inferred.')
p('One incident groups repeated qualifying readings. Fictional calls and inbox entries stay inside the simulation. A missing movement reading cannot establish stillness.')

chapter('4   Single-phase electrical model')
p('The virtual home assumes a 230 V RMS, 50 Hz supply and three parallel resistive branches. All loads have unity power factor. With branch currents in phase, the total RMS current is their sum and the active power in watts is P = V × I × PF.')
sub('Worked example at the first recorded observation')
grid([['Branch','Rated power (W)','Current (A)','Resistance (Ω)'],
['Living room lamps','115','0.50','460.0'],['Kitchen hotplate','920','4.00','57.5'],
['Bedroom lamps','115','0.50','460.0'],['Combined load','1,150','5.00','46.0']], [2.1,1.55,1.25,1.6],(1,2,3))
p('For the hotplate, R = V² / P = 230² / 920 = 57.5 Ω. At nominal voltage its current is 230 / 57.5 = 4 A. The two lamp branches add 0.50 A each. The supply therefore delivers 230 × 5 × 1 = 1,150 W, equal to the three branch powers added together. The equivalent resistance is 230 / 5 = 46 Ω.')
sub('Changing voltage and load')
p('The nominal resistances remain fixed when voltage varies. At 229 V with all three nominal loads, current falls to 229 / 46 = 4.978 A and active power to 229² / 46 = 1,140.02 W. The offline recording reproduces this example at observation 11. A constant-power assumption would give a different current.')
p('The overload drill adds resistive stages of 920 W each at nominal voltage. A brief rise can cross the threshold without lasting long enough to start an incident. The examiner can select Show calculation and choose a recorded observation to inspect the arithmetic.')
sub('Supply interruption and unknown inputs')
p('A known zero voltage de-energises the branches. Current and power then become zero. Missing telemetry leaves the corresponding calculation unknown. The overlay stops moving during supply loss. Apartment lighting remains visible for orientation.')
p('Both the scheduled outage and the short-circuit trial interrupt supply. Only the latter supplies the simulated fault indication. This model does not calculate fault transients or assess protection equipment.')

chapter('5   Household learning and evaluation design')
sub('Separate households before generating windows')
p('Seeds 8000–8059 define 60 synthetic households. A schedule offset of up to six hours in either direction gives each household a different routine. The first 28 days establish its reference frequencies. Each of the next 48 days supplies one 20-observation trial. The presentation seed 24 stays outside the benchmark.')
grid([['Partition','Households','Trials','Use'],['Training',36,1728,'Fit scaling and weights'],['Validation',12,576,'Select each cutoff'],['Test',12,576,'Evaluate once']], [1.35,1.2,0.85,3.1],(1,2))
sub('Define the label independently')
p('An independent draw marks roughly 30% of returns as unplanned. Their times shift by 40–499 minutes. About 12% of planned returns also shift, by 30–209 minutes. Overlap creates ordinary exceptions and unusual returns at plausible hours. The classifier cannot observe the intended time, label, household ID, seed or scenario.')
p('Each entrance occurs at observation 7–12. The generator drops roughly 3% of observations. All methods require an open door, a measured entry and a one-person increase from a consecutive previous sample. Every eligible trial contributes one binary outcome. Excluded trials remain in the raw data.')
sub('Fit and explain the decision')
cite(p('We used scikit-learn to fit an L2-regularised logistic regression after standardising features on training data.'),3)
p('Inputs are the sine and cosine of the hour, prior occupancy, time since change, recent change count, fraction of prior days with entry at that hour and fraction with living room occupancy at the half hour. The last two are omitted in the ablation. Changes use at most six earlier observations.')
p('The intercept plus the sum of standardised values times coefficients gives the log odds. A logistic transform produces the score. We searched cutoffs from 0.01 to 0.99 in 0.01 steps for the highest validation F1. The selected cutoffs were 0.37 with routine features and 0.16 without them. The fixed rule flags 22:00 through 05:59.')

chapter('6   Held-out results and error analysis')
p(f'All methods could score {b["eligible"]} of {b["windows"]["test"]} test trials ({b["coverage"]:.1%}). Of the 37 exclusions, nine were unusual. Among eligible trials, 167 were unusual ({b["prevalence"]:.1%}) and 372 were ordinary. A positive prediction means the entry warrants review.')
methods = [('fixed','Clock rule'),('personalized','Household model'),('withoutRoutine','Without routine')]
grid([['Detector','TP','FN','FP','TN','Accuracy','Precision','Recall','F1']]+[
    [label]+[m[k][x] for x in ['tp','fn','fp','tn']]+[f'{m[k][x]:.1%}' for x in ['accuracy','precision','recall','f1']] for k,label in methods
], [1.38,.43,.42,.42,.43,.91,.93,.80,.78],range(1,9))
p('TP and FN count unusual trials correctly flagged and missed. FP and TN count ordinary trials flagged and left quiet. Accuracy is (TP + TN) / 539. Precision is TP / (TP + FP). Recall is TP / (TP + FN). F1 is 2TP / (2TP + FP + FN).')
sub('What the household reference contributed')
canvas = Image.new('RGB',(1350,460),'white')
draw = ImageDraw.Draw(canvas)
font = ImageFont.truetype('times.ttf',39)
for i,(key,label) in enumerate(methods):
    y = i*148+12
    draw.text((10,y+29),label,fill='#162d31',font=font)
    for offset,field,colour in [(0,'fp','#24685e'),(55,'fn','#7a4932')]:
        value = m[key][field]
        end = 364+value*1.85
        if value: draw.rectangle((364,y+offset,end,y+offset+40),fill=colour)
        draw.text((int(end+14),y+offset-3),str(value)+' '+('false alerts' if field=='fp' else 'misses'),fill='#162d31',font=font)
buf=BytesIO()
canvas.save(buf,format='PNG')
buf.seek(0)
fig(buf,6.35,'Figure 2. False alerts and misses on the same 539 eligible trials. Bar lengths show counts.')
p('The household model correctly classified 497 trials against 314 for the clock rule. Without routine features, the selected cutoff flagged every eligible trial. Its perfect recall came at the cost of 372 false alerts. This comparison depends on the simulated schedules and the validation objective.')
sub('Two trials where the clock rule won')
a, z = cases['H49-52'], cases['H53-30']
p(f'In {a["id"]}, a planned return at 21:00 scored {float(a["personalizedScore"]):.3f}, above the review cutoff. In {z["id"]}, an unusual return at 22:00 scored only {float(z["personalizedScore"]):.3f}. The clock rule stayed quiet on the first and flagged the second. The Engineering view lets an examiner inspect the recorded prefix for each error.')

chapter('7   Detection and delivery timing')
p('The simulator measures detection delay from the first relevant observation to the recorded rule decision. In the smoke trial the first change occurred at observation 6, five simulated seconds after the start. The rule fired at observation 9, eight seconds after the start. The difference is three simulated seconds. The fictional call and inbox entries carry the decision time.')
records = timing['records']
web = [r for r in records if r['display']=='Web dashboard']
grid([['Drill','First change','Decision','Delay (s)','Runs']]+[
    [trial.replace('-',' ').capitalize().replace('Lpg','LPG'),r['firstChangeSeq'],r['detectedSeq'],r['detectionDelayMs']//1000,len(group)]
    for trial in dict.fromkeys(r['trial'] for r in web)
    for group in [[r for r in web if r['trial']==trial]] for r in group[:1]
], [2.42,1.28,1.04,.95,.81],(1,2,3,4))
sub('Foreground render acknowledgements')
p('The server measured elapsed time on one monotonic clock from dispatch until a client replied after two animation-frame callbacks. These values include the return path. Chrome 158 and an Android 15 x86_64 emulator ran on the same Windows laptop at normal simulation speed. Android connected by ADB reverse.')
grid([['Client','Trials','Replies','Median (ms)','p95 (ms)']]+[
    [s['display'],name,str(q['acknowledged'])+'/'+str(q['attempts']),f'{q["medianMs"]:.1f}',f'{q["p95Ms"]:.1f}'] for s in timing['summary']
    for name,q in [('All',s['all']),('Smoke',s['smoke'])]
], [1.63,1.0,1.0,1.53,1.34],(2,3,4))
p('The three smoke repeats are included in the eleven trials. Neither client missed a reply. Nearest-rank p95 equals the largest response in each small group. Chrome took 1,297.4 ms for kitchen fire and Android took 278.5 ms for a voltage swing. The trace cannot identify the cause of either delay. No accelerated playback was included.')



chapter('8   Offline operation and verification')
p('The laptop remained authoritative throughout a staged outage. Chrome could use only loopback. The emulator could still reach the laptop subnet while routes outside it were unavailable. The separate local history service stopped. The two clients acknowledged the same smoke incident.')
para = centered('')
para.paragraph_format.keep_with_next=True
for n,path in enumerate(['android-360-dark-alert','android-360-dark-disconnected','android-replay']):
    if n: para.add_run('    ')
    para.add_run().add_picture('evidence/offline/'+path+'.png',width=Inches(1.89))
centered('Figure 3. Android shows a paused warning, stale readings during loss of the laptop and silent replay at observation 9. All three captures come from the same offline drill.','Caption')
sub('Separate loss of the laptop connection')
p(f'We blocked the emulator route to the laptop after observation {smoke["before"]}. The phone showed the age of its last reading and retained history. After reconnection it matched observation {smoke["restored"]} and kept one incident, one recorded sound and two fictional contacts. SQLite replay crossed the decision boundary without writing another sound or changing the recording.')
p('One completed run waited in the MongoDB outbox. After the history process returned, the queue emptied. Two further restarts still yielded a single synced run. The receiver uses the run ID for duplicate suppression and checks the public recording. This experiment used a second local service with a separate database.')

chapter('9   Conclusions and limitations')
sub('What the tests support')
p('On the shared eligible test set the household model reduced false alerts from 110 to 23 and missed entries from 115 to 19 compared with the clock rule. For these households, prior routine improved the distinction between planned and shifted returns. A review alone cannot establish unauthorised entry. Explicit hazard rules remain independent of that classifier.')
p('The software delivered a coherent alert history across two foreground clients during a virtual internet outage. Losing the laptop connection separately made readings stale. This distinction matters during a demonstration because seeing a cached alert does not prove that the phone is receiving new information.')
sub('What could change the outcome')
p('A single generator creates both calibration and evaluation schedules. Its deliberate timing shifts make historical frequencies informative by construction. Missing samples excluded 37 windows. Households also contribute repeated observations, so treating every window as an independent household would overstate the strength of the evidence.')
p('The model without routine information selected a low cutoff that flagged every test window. Its result describes this training and validation procedure. A different cost for false alerts, richer sensor histories or a different schedule distribution could change the ranking.')
p('The 28 automated checks covered role boundaries, seed repeatability, arithmetic, duplicate delivery, model parity, missing observations and persistence. The fresh emulator opened the signed APK without a development server. A sound record proves that the application requested a tone. Actual audibility was not measured.')
sub('Next experiments')
p('Repeat the timing campaign on a physical handset and a separate laptop across a trusted local network. Record cold starts separately from steady-state runs. Test an actual internet uplink loss while preserving the local link, then repeat after intentionally losing the laptop connection.')
p('For a later study, define a consent and privacy procedure before collecting household observations. Hold out whole homes, vary work schedules and calibration lengths, and report coverage alongside false alerts per household. A physical electrical study would require separately calibrated measurements and a defined validation protocol.')

chapter('Appendix   References and reproducibility')
sub('Published sources')
for i,(author,title,locator,url) in enumerate(refs):
    par=p(f'{i+1}. {author} “{title}.” {locator}. ')
    link=tag(par._p,'hyperlink')
    link.set(qn('r:id'),par.part.relate_to(url,RT.HYPERLINK,is_external=True))
    r=tag(link,'r')
    tag(tag(r,'rPr'),'u',val='single')
    tag(r,'t').text='Source record'
sub('Project evidence')
p('The included results-v1.json records the benchmark, receipt timestamps, connection method and source hashes. The raw prediction and delivery files retain excluded examples and individual run IDs. The screenshots in Figures 1 and 3 come from the project’s own rehearsal. Figure 2 uses the recorded confusion counts.')
grid([['Check','Files or commands from the project root'],
      ['Training','ml/README.md and ml/train.py describe household generation, fitting, thresholds and export.'],
      ['Recalculation','Run npm.cmd test and npm.cmd run report:freeze in a copy containing the frozen evidence.'],
      ['Raw outcomes','ml/artifacts/predictions.csv and evidence/delivery.csv'],
      ['Offline rehearsal','evidence/offline/reconnect.json, replay.json, sync.json and verified.json'],
      ['Device build','evidence/fresh/install.json records the installed APK digest and emulator version.']], [1.57,4.93])
sub('Institutional review')
p('College formatting, student details and approvals remain pending. These spaces are reserved for the institution’s review process.')
sign=p('______________________________                ______________________________')
sign.paragraph_format.space_before=Pt(49)
sign.paragraph_format.keep_with_next=True
p('Student representative [Name]                          Project guide [Name]')
p('Date [DD/MM/YYYY]                                     Date [DD/MM/YYYY]')
d.save(out/'Relay-Home-Report.docx')

