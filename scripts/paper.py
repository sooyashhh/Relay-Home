"""Generate the editable conference draft from the locked entry experiment."""
import csv, hashlib, json
from pathlib import Path
from collections import Counter
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

root = Path('deliverables/paper')
root.mkdir(parents=True, exist_ok=True)
data = json.loads(Path('deliverables/report/results-v1.json').read_text('utf8'))
raw = Path('ml/artifacts/predictions.csv')
assert hashlib.sha256(raw.read_bytes()).hexdigest()==data['sources'][raw.as_posix()]
rs=[r for r in csv.DictReader(raw.open()) if r['eligible']=='1']
correct=lambda r,k: r[k]==r['label']
pairs=Counter((correct(r,'fixed'),correct(r,'personalized')) for r in rs)
assert [pairs[k] for k in [(True,True),(False,True),(True,False),(False,False)]]==[291,206,23,19]
households=[]
for home in sorted({r['household'] for r in rs}):
    subset=[r for r in rs if r['household']==home]
    households.append([home,len(subset),sum(correct(r,'fixed') for r in subset),sum(correct(r,'personalized') for r in subset)])
assert len(households)==12 and all(h[3]>h[2] for h in households)
assert households[10]==['H59',46,5,43] and households[2]==['H51',43,33,37]
with (root/'paired-outcomes.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['household','eligible','clockCorrect','personalizedCorrect'])
    w.writerows(households)
d=Document()
sec=d.sections[0]
sec.page_width,sec.page_height=Inches(8.5),Inches(11)
sec.left_margin=sec.right_margin=Inches(.75)
sec.top_margin=sec.bottom_margin=Inches(.8)
d.core_properties.author='Relay Home project team'
d.core_properties.title='Learning Household Entry Routines from Synthetic Observations'
for style,size in [('Normal',10),('Title',21),('Heading 1',11),('Heading 2',10)]:
    s=d.styles[style]
    s.font.name='Times New Roman'
    s.font.size=Pt(size)
    s.font.bold=False
    s.font.color.rgb=RGBColor(0,0,0)
    s.paragraph_format.space_before=Pt(6 if style.startswith('Heading') else 0)
    s.paragraph_format.space_after=Pt(4)
    s.paragraph_format.line_spacing=1.04
    for f in s.element.xpath('./w:rPr/w:rFonts'):
        for k in list(f.attrib):
            if 'theme' in k.lower(): del f.attrib[k]
    for border in s.element.xpath('./w:pPr/w:pBdr'):
        border.getparent().remove(border)

def par(text,style='Normal',align=3):
    line=d.add_paragraph(text,style)
    line.alignment=align
    return line

def section(name):
    par(name,'Heading 1',1).paragraph_format.page_break_before = name=='III. RESULTS'

def table(rows,widths):
    t=d.add_table(rows=0,cols=len(widths))
    t.autofit=False
    for c,width in zip(t.columns,widths): c.width=Inches(width)
    for i,row in enumerate(rows):
        for j,(cell,x) in enumerate(zip(t.add_row().cells,row)):
            cell.width=Inches(widths[j])
            line=cell.paragraphs[0]
            line.alignment=2 if j else 0
            line.paragraph_format.space_before=Pt(2)
            line.paragraph_format.space_after=Pt(2)
            r=line.add_run(str(x))
            r.font.size=Pt(9)
            r.bold=i==0
            if i==0:
                shade=OxmlElement('w:shd')
                shade.set(qn('w:fill'),'E1EBEA')
                cell._tc.get_or_add_tcPr().append(shade)

par('Learning Household Entry Routines from Synthetic Observations','Title',1)
par('[Author names]     Department of Electrical Engineering, [Institution], Nashik, India','Normal',1)
par('IEEE-style conference draft for academic review','Normal',1)
cols=d.add_section(WD_SECTION.CONTINUOUS)._sectPr.xpath('./w:cols')[0]
cols.set(qn('w:num'),'2')
cols.set(qn('w:space'),'360')
paragraph=par('Abstract—')
paragraph.add_run('A fixed night interval cannot represent every household’s usual return time. We compared a clock rule with logistic regression on 539 eligible trials from 12 unseen synthetic households. The classifier used two household frequencies derived from 28 earlier days. Its accuracy was 92.2% versus 58.3% for the clock rule. It correctly classified 206 returns missed by the clock rule, while the rule alone was correct on 23 returns. Removing both frequencies led the validation-selected model to flag every eligible trial. The experiment measures simulated deviations from a schedule. An unusual return does not establish an intrusion.')
for r in paragraph.runs: r.bold=True
par('Index Terms—Activity modelling, household routines, logistic regression, synthetic sensor data.').runs[0].italic=True

section('I. INTRODUCTION')
par('An entry at 22:00 could be a late exception for one household and a typical return for another. A rule based on clock time alone treats the two cases identically. We ask whether simple frequencies from a household’s earlier observations improve prediction on homes excluded from model training.')
par('CASAS illustrates how a lightweight home installation can support activity analysis [1]. Van Kasteren et al. evaluated activity recognition on annotated residential data [2]. Our target is narrower. We count one decision per return and distinguish a shifted schedule from a planned return, including ordinary exceptions. The simulator gives us a known label without monitoring a person or inviting an examiner to stage an emergency.')
par('Three design choices make the comparison inspectable. We split by household before creating trials, expose identical observation prefixes to both methods and retain excluded windows. We also examine cases where the fixed rule wins.')

section('II. EXPERIMENTAL DESIGN')
par('A. Household calibration and labels','Heading 2',0).runs[0].italic=True
par('We assigned 60 households with seeds 8000–8059 to training, validation and test sets of 36, 12 and 12 homes. Each household had a fixed schedule offset within six hours of the base time. Its two residents followed weekday and weekend routines with timing variation. We reserved days 0–27 for calibration. Each of the next 48 days supplied one 20-observation trial.')
par('An independent draw selected approximately 30% of returns for an unplanned shift of 40–499 minutes in either direction. Approximately 12% of planned returns included a benign change of 30–209 minutes. These intervals overlap. Neither the night rule nor a model prediction determines the label.')
par('Each trial contained one scheduled entrance at observation 7–12. The generator dropped about 3% of observations. An eligible entrance required a measured entry, an open door and one additional occupant relative to the immediately preceding sample. Missing evidence excluded the trial for all methods.')
par('B. Methods and inference','Heading 2',0).runs[0].italic=True
par('The fixed rule marks 22:00 through 05:59 for review. The classifier receives the sine and cosine of local hour, prior occupancy, time since change and a recent-change count. Change features use at most six earlier observations. Two further features measure the fractions of calibration days with an entry in the observed hour and with living-room occupancy at the half hour.')
par('We fitted a standardiser and L2-regularised logistic regression on the training partition with scikit-learn [3]. For feature j, let zⱼ denote the observation minus its training mean divided by its training standard deviation. The score is the logistic transform of the intercept plus the sum of weighted zⱼ values. The two largest absolute contributions explain the score on the log-odds scale.')
par('We independently selected each cutoff by maximising validation F1 over 0.01–0.99 in steps of 0.01. Ties favoured the value nearest 0.50 and then the lower value. The full model used 0.37. The ablation retrained without both frequency features and used 0.16. Model inputs exclude identifiers, the intended arrival time, seed, label and subsequent observations.')
par('The Node implementation reproduced Python scores within an absolute tolerance of 10⁻¹⁰ on every eligible test vector for both models. Changing private labels and subsequent observations left the input prefix unchanged. A separate live demonstration used seed 24 and contributed no evaluation trials.')

par('C. Counting errors','Heading 2',0).runs[0].italic=True
par('Each eligible trial produces one binary decision. A true positive (TP) is a flagged unplanned return. False positives (FP) are flagged planned returns and false negatives (FN) are missed unplanned returns. We compute F1 as 2TP / (2TP + FP + FN). Each trial carries the same weight.')
section('III. RESULTS')
par('Of 576 test trials, 539 met the evidence requirement for 93.6% coverage. Nine of the 37 exclusions were unusual. The remaining 167 unusual returns accounted for 31.0% of eligible trials. Table I counts a review as a positive decision.')
par('TABLE I.  TEST OUTCOMES ON IDENTICAL TRIALS',align=1)
methods=[('Clock','fixed'),('Routine','personalized'),('Ablated','withoutRoutine')]
metrics=data['benchmark']['metrics']
table([['Method','TP','FN','FP','TN','F1']]+[[name]+[metrics[k][v] for v in ['tp','fn','fp','tn']]+[f"{metrics[k]['f1']:.3f}"] for name,k in methods],[.82,.46,.46,.46,.46,.71])
par('The full model correctly classified 497 trials compared with 314 for the fixed rule. Precision rose from 32.1% to 86.5% and recall from 31.1% to 88.6%. The ablated classifier flagged all 539 trials, yielding 100% recall but only 31.0% precision. A high recall alone conceals the burden of 372 false alerts.')
par('A. Paired disagreements','Heading 2',0).runs[0].italic=True
par('Both methods were correct on 291 trials and both were wrong on 19. The full model alone was correct on 206 trials, while the clock rule alone was correct on 23. Thus 183 additional correct decisions account for the observed 33.95 percentage point gain before rounding the displayed accuracies.')
par('Every test household had more correct decisions with the full model. The size of the gain varied. Household H59 improved from 5 to 43 correct predictions among 46 eligible trials. For H51 the corresponding counts were 33 and 37 among 43. Repeated trials from the same home share a calibration profile, so the 539 observations cannot be treated as 539 independent households.')
par('B. A counterexample at the same hour','Heading 2',0).runs[0].italic=True
par('Two consecutive trials in H53 illustrate the limit of hour-level evidence. At 22:00 on day 30, the return was unusual but the model score was only 0.035. The clock rule flagged it. On day 31 at the same hour, the planned return scored 0.031. This time the model was correct and the clock rule raised a false alert. A history of frequent entries can mask a genuine schedule change.')
section('IV. INTERPRETATION AND LIMITS')
par('The comparison suggests that two time-specific frequencies can help a compact model transfer across simulated schedules. The ablation also shows that generic recent movement and the hour alone carried insufficient information at the selected cutoff. The result depends on how the simulation assigns shifts and how validation trades missed entries against false alerts.')
par('One generator produced every household. Its schedule offsets make individual timing especially informative. The experiment leaves open how visitors, long absences, irregular work or correlated sensor failures would affect coverage. The binary label measures schedule deviation. It provides no ground truth for theft or medical danger.')
par('A follow-up should vary the calibration window and penalty for false alerts, hold out whole households and measure the rate of false reviews per home. Evaluating real observations would require consent, privacy safeguards and independent annotation. The supplied predictions.csv retains every trial, including the excluded rows, and paired-outcomes.csv gives the household totals.')

par('The held-out comparison uses one partition and the same evidence requirement for all three detectors. A live system must handle missing samples even when it cannot score a return. We therefore report coverage separately and retain the unscored trials in the evidence file. Treating missing entries as ordinary would change both the denominator and the practical meaning of an error.')
section('V. CONCLUSION')
par('On this synthetic benchmark the personalised model reduced false alerts from 110 to 23 and missed returns from 115 to 19. Retaining the simpler rule as a comparator exposed cases where personalisation failed. The observed improvement supports further study of household calibration for quiet review of entry activity.')

section('REFERENCES')
for prefix,title,ending,url in [
('[1] D. J. Cook, A. S. Crandall, B. L. Thomas, and N. C. Krishnan, “','CASAS: A smart home in a box','”, Computer, vol. 46, no. 7, 2013, doi: 10.1109/MC.2012.328.','https://pubmed.ncbi.nlm.nih.gov/24415794/'),
('[2] T. van Kasteren, A. Noulas, G. Englebienne, and B. Kröse, “','Accurate activity recognition in a home setting','”, in Proc. UbiComp, 2008, pp. 1–9, doi: 10.1145/1409635.1409637.','https://research.utwente.nl/en/publications/accurate-activity-recognition-in-a-home-setting/'),
('[3] F. Pedregosa et al., “','Scikit-learn: Machine learning in Python','”, J. Mach. Learn. Res., vol. 12, pp. 2825–2830, 2011.','https://www.jmlr.org/papers/v12/pedregosa11a.html')]:
    line=par(prefix,align=0)
    link=OxmlElement('w:hyperlink')
    link.set(qn('r:id'),line.part.relate_to(url, RT.HYPERLINK,is_external=True))
    line._p.append(link)
    link.append(line.add_run(title)._r)
    line.add_run(ending.replace('”,', ',”'))
d.save(root/'Relay-Home-Paper.docx')
