"""Verify the released report with python-docx and pypdf."""
import json
from pathlib import Path
from zipfile import ZipFile
from docx import Document
from pypdf import PdfReader

root = Path('deliverables/report')
data = json.loads((root/'results-v1.json').read_text('utf8'))
source = root/'Relay-Home-Report.docx'
doc = Document(source)
pdf = PdfReader(str(source.with_suffix('.pdf')))
assert len(pdf.pages) == 12
text = [' '.join(page.extract_text().split()) for page in pdf.pages]
with ZipFile(source) as z:
    for name in ['document', 'footnotes']:
        links = z.read('word/_rels/'+name+'.xml.rels')
        for target in ['pubmed.ncbi.nlm.nih.gov/24415794/', 'research.utwente.nl/en/publications/accurate-activity-recognition-in-a-home-setting/', 'www.jmlr.org/papers/v12/pedregosa11a.html']:
            assert target.encode() in links
assert len(doc.inline_shapes)==6

def table(i):
    return [[c.text for c in r.cells] for r in doc.tables[i].rows[1:]]

for row,k in zip(table(5),['fixed','personalized','withoutRoutine'],strict=True):
    m=data['benchmark']['metrics'][k]
    expected=[str(m[x]) for x in ['tp','fn','fp','tn']]+[f'{m[x]:.1%}' for x in ['accuracy','precision','recall','f1']]
    assert row[1:]==expected and ' '.join(expected) in text[7], row
timings=data['delivery']
groups=[s[k] for s in timings['summary'] for k in ['all','smoke']]
for row,g in zip(table(7),groups,strict=True):
    expected=[f"{g['acknowledged']}/{g['attempts']}",f"{g['medianMs']:.1f}",f"{g['p95Ms']:.1f}"]
    assert row[2:]==expected and ' '.join(expected) in text[8], row
for row in table(6):
    rows=[i for i in timings['records'] if i['trial'].replace('-',' ')==row[0].lower() and i['display']=='Android app']
    assert rows and len(rows)==int(row[4])
    for r in rows:
        assert [r['firstChangeSeq'],r['detectedSeq'],r['detectionDelayMs']//1000]==list(map(int,row[1:4]))
    assert ' '.join(row) in text[8]
assert '1,150' in text[5] and '1,140.02' in text[5]
assert 'H49-52' in text[7] and 'H53-30' in text[7]
print('PASS 12 pages, 6 images, 3 references, 3 classifiers, 9 drill rows and 4 timing groups.')

paper = Path('deliverables/paper/Relay-Home-Paper.docx')
doc = Document(paper)
pdf = PdfReader(str(paper.with_suffix('.pdf')))
assert len(pdf.pages) == 2
page = ' '.join(pdf.pages[1].extract_text().split())
for row,key in zip(table(0),['fixed','personalized','withoutRoutine'],strict=True):
    m = data['benchmark']['metrics'][key]
    expected = [str(m[k]) for k in ['tp','fn','fp','tn']] + [f"{m['f1']:.3f}"]
    assert row[1:] == expected and ' '.join(expected) in page
assert all(str(n) in page for n in (291,206,23,19))
print('PASS 2 paper pages, 3 classifier rows and paired counts.')
