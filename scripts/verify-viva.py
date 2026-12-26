"""Check the editable viva against the frozen measurements, from the workspace root."""
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from openpyxl import load_workbook

target = sys.argv[1] if len(sys.argv)>1 else 'deliverables/presentation/Relay-Home-Viva.pptx'
data = json.loads(Path('deliverables/report/results-v1.json').read_text('utf8'))
metrics = data['benchmark']['metrics']
cues = Path('deliverables/presentation/cues.json')
if len(sys.argv)>2:
    cues = Path(sys.argv[2])
expected = json.loads(cues.read_text('utf8'))
assert len(expected) == 13

def strings(node):
    return [v.text or '' for v in node.findall('.//{*}t')]

with ZipFile(target) as z:
    assert z.testzip() is None
    assert len([n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml',n)]) == 13
    slides = {}
    for i, cue in enumerate(expected,1):
        slide = ET.fromstring(z.read(f'ppt/slides/slide{i}.xml'))
        slides[i] = strings(slide)
        assert slides[i][0] and not slides[i][0].endswith('.')
        assert len(slide.findall('.//{*}tbl')) == int(i in (5,7,9,10,11))
        notes = ET.fromstring(z.read(f'ppt/notesSlides/notesSlide{i}.xml'))
        paras = notes.findall('.//{*}txBody/{*}p')[:6]
        assert [''.join(strings(p)) for p in paras] == ['Notes', *cue['cues'], '', '', 'Sources', *cue['sources']], i
        for j in (0,4):
            assert paras[j].find('.//{*}rPr').get('b') == '1'
            assert paras[j+1].find('.//{*}buChar') is not None

    chart = ET.fromstring(z.read('ppt/slides/charts/chart1.xml'))
    series = chart.findall('.//{*}ser')
    book = load_workbook(BytesIO(z.read('ppt/slides/charts/embeddings/package.xlsx')))
    ws = book.active
    assert ws['B5'].value.startswith('Relay Home, results-v1.json')
    assert len(series) == 2
    for line, col, name in zip(series, 'BD', ['fixed','personalized']):
        m = metrics[name]
        assert [ws[f'{col}2'].value,ws[f'{col}3'].value] == [m['fp'],m['fn']]
        assert [float(v.text) for v in line.findall('./{*}val//{*}v')] == [m['fp'],m['fn']]
        assert f"{m['accuracy']:.1%}" in ' '.join(slides[8])
        assert str(m['tp']+m['tn']) in ' '.join(slides[8])
    assert slides[9][6:18] == [
        part for label, key in [('Clock rule','fixed'),('Household model','personalized'),
                               ('Without routine features','withoutRoutine')]
        for part in [label, *[f'{metrics[key][k]:.1%}' for k in ('precision','recall','f1')]]
    ]
    for item in data['delivery']['summary']:
        v = item['all']
        start = slides[11].index(item['display'])
        assert slides[11][start+1:start+4] == [f"{v['acknowledged']}/11",
            f"{v['medianMs']:.1f} ms", f"{v['p95Ms']:.1f} ms"]
print('13 slides with notes and sources, 5 tables, both chart series, embedded workbook and timing rows verified.')
