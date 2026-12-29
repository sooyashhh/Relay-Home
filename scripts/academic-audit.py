"""Check academic tables against the published evidence. No media, network or toolkit required."""
import argparse
import csv
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
out = root / 'deliverables/academic-29'
evidence = root / 'evidence/entry'


def rows(name):
    with (evidence / name).open(encoding='utf-8-sig', newline='') as handle:
        return list(csv.DictReader(handle))


def check(actual, expected, where):
    if actual != expected:
        raise ValueError(f'{where}: {actual!r} != {expected!r}')


def tables(z, path):
    doc = ET.fromstring(z.read(path))
    return [[[''.join(c.itertext()).strip() for c in r.findall('{*}tc')]
             for r in t.findall('{*}tr')] for t in doc.findall('.//{*}tbl')]


def word(stem, notes):
    with ZipFile(out / (stem + '.docx')) as doc:
        xml = ET.fromstring(doc.read('word/document.xml'))
        check(len(xml.findall('.//{*}footnoteReference')), notes, stem)
        return tables(doc, 'word/document.xml')


def detections(name, method, view=None):
    data = [r for r in rows(name) if r['scene'] in ('pp157', 'pp195')
            and r['method'] == method and r.get('display') == view]
    check(len(data), 2 if view else 4, name)
    hit, extra, missed = [sum(int(r[k]) for r in data) for k in ('tp', 'fp', 'fn')]
    return [f'{hit:,}', f'{extra:,}', f'{missed:,}', f'{hit/(hit+extra):.2%}', f'{hit/(hit+missed):.2%}']


def audit(viva):
    report = word('Engineering-report', 6)
    study = word('Research-paper', 3)
    bench = rows('preview-stress.csv')
    samples = []
    for condition in ['native', '200 ms floor']:
        for version in (['baseline', 'first alignment', 'revised'] if condition == 'native' else ['baseline', 'revised']):
            r, = [x for x in bench if x['condition'] == condition and x['version'] == version]
            samples.append([r['aligned'], f"{int(r['observation_ms'])/1000:.3f}", r['cpu_s'],
                            f"{int(r['wall_ms'])/1000:.3f}", r['peak_MiB']])
    check([r[1:] for r in report[3][1:]], samples, 'CPU')
    boxes = [detections('low-light-counts.csv', m, v)
             for m, v in [('nano', 'deployed'), ('m', 'deployed'), ('m', 'second')]]
    crossings = [detections('low-light-events.csv', m) for m in ('nano', 'm')]
    check([r[1:] for r in study[0][1:]], boxes, 'Observation counts')
    check([r[1:] for r in study[1][1:]], crossings, 'Crossings')
    for path in sorted(evidence.glob('exam-rehearsal*.json')):
        run = json.loads(path.read_text(encoding='utf8'))
        check([run[k] for k in ('timed', 'physical', 'liveDispatch', 'recording')], [True, False, False, 'PP63'], path.name)
        start = 0
        check(len(run['result']), 10, path.name)
        for cue in run['result']:
            check(start <= cue['startMs'] <= cue['finishMs'] < cue['deadlineMs'], True, cue['name'])
            start = cue['deadlineMs']
        check(start == 600000 and run['elapsedMs'] >= start, True, path.name)
    print('PASS report, research tables, nine footnotes and archived cue deadlines')
    if not viva:
        return
    with ZipFile(out / 'Relay-Home-viva.pptx') as deck:
        for i in range(1, 10):
            note = ET.fromstring(deck.read(f'ppt/notesSlides/notesSlide{i}.xml'))
            check('Sources' in ' '.join(note.itertext()), True, f'Slide {i}')
        def grid(i):
            table, = tables(deck, f'ppt/slides/slide{i}.xml')
            return table[1:]
        check([r[1:] for r in grid(7)], [samples[i][:4] for i in (0, 2, 3, 4)], 'Slide 7')
        check([r[1:] for r in grid(8)], crossings, 'Slide 8')
        receipts = json.loads((root / 'evidence/rehearsal20/reconnect.json').read_text(encoding='utf8'))
        check([r[2] for r in grid(4)[1:3]],
              [str(round(r['roundTripMs']))+' ms round trip' for r in receipts['records']], 'Slide 4')
        check([r[1:] for r in grid(5)], [['575 W', '995.9 var', '1,150 VA', '0.50'],
                                          ['1,150 W', '0 var', '1,150 VA', '1.00']], 'Slide 5')
    print('PASS four native tables and nine sourced speaker notes in the local deck')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--viva', action='store_true', help='Include the private local PowerPoint export')
    audit(parser.parse_args().viva)
