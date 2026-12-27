"""Independently verify the annotated study and recount before publishing aggregates."""
import csv
import json
from pathlib import Path
import runpy
from personpath import clips, root, prepare

night = runpy.run_path('scripts/night-audit.py')
audit, values = night['audit'], night['values']


def key(r):
    return r['scene'], r['direction'], r['method']


def recount():
    prepare()
    old = {key(r): r for r in audit['read'](Path('evidence/entry/motion-events.csv'))}
    rows = audit['read'](root/'personpath-events.csv')
    entries = {key(r): r for r in rows}
    assert len(old) == 172 and len(entries) == len(rows) == 188
    regressions = []
    for k, row in entries.items():
        if k in old:
            for field in ('reference_ms', 'original_ms', 'tp', 'fp', 'fn', 'close', 'close_original'):
                assert old[k][field] == row[field], (k, field)
        truth = values(row['reference_ms'])
        assert truth == sorted(truth)
        close = sum(any(i != j and abs(a-b) <= 1200 for j,b in enumerate(truth)) for i,a in enumerate(truth))
        assert int(row['close']) == close
        for prefix, field in [('', 'original'), ('edge_', 'edge')]:
            obs = values(row[field+'_ms'])
            assert obs == sorted(obs) and all(t >= 0 and t % 200 == 0 for t in obs)
            tp = audit['count'](truth, obs)
            assert [tp, len(obs)-tp, len(truth)-tp] == [int(row[prefix+n]) for n in ('tp','fp','fn')]
            assert 0 <= int(row['close_'+field]) <= min(close,tp)
        assert int(row['edge_tp']) == int(row['tp'])+int(row['gained'])-int(row['lost'])
        if int(row['lost']) or int(row['edge_fp']) > int(row['fp']):
            regressions.append(k)
    assert old.keys() <= entries.keys()
    fields = 'tp fp fn small_hits small_labels overlap_hits overlap_labels low_visibility_hits low_visibility_labels'.split()
    with (root/'personpath-boxes.csv').open('w', newline='') as output:
        writer = csv.writer(output, lineterminator='\n')
        writer.writerow(['scene','method',*(f.replace('low_visibility','severe') for f in fields)])
        for n in clips:
            scene = f'pp{n}'
            raw = json.loads((root/(scene+'.json')).read_text())['truth']
            samples = json.loads((root/(scene+'.frames')).read_text())
            assert len(raw) == len(samples)
            for direction in ('left','right'):
                truth = night['reference'](raw, direction, 5)
                for method in ('nano','m'):
                    row = entries[scene,direction,method]
                    assert values(row['reference_ms']) == truth
                    for col in ('original_ms','edge_ms'):
                        assert all(t < 200*len(raw) for t in values(row[col]))
            # Use the existing IoU matcher. Its low-visibility bucket here
            # represents the publisher's categorical severe-occlusion flag.
            visible = [[dict(p,visibility=0 if p['severe'] else 1) for p in frame if not p['hidden']] for frame in raw]
            for method, counts in night['boxes'](visible, samples, 1).items():
                line = [scene,method,*(counts[k] for k in fields)]
                writer.writerow(line)
                print(*line)
    print('Verified 172 original timelines and 16 fresh comparisons')
    print('Regressions', len(regressions), regressions[:12])


if __name__ == '__main__':
    recount()
