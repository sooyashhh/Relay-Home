"""Independent event recount and decision report for the fixed detector comparison."""
import csv
from collections import defaultdict
from pathlib import Path

cache = Path('.relay-cache/detector-check')
evidence = Path('evidence/entry')


def read(path):
    with path.open(newline='', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))


def values(field):
    return [int(t) for t in field.split('|') if t]


def count(truth, observed):
    # Ordered one-to-one interval match, independent from the minimum-cost assignment.
    i = j = hits = 0
    while i < len(truth) and j < len(observed):
        if observed[j] < truth[i] - 400:
            j += 1
        elif observed[j] > truth[i] + 1600:
            i += 1
        else:
            hits += 1
            j += 1
            i += 1
    return hits


def key(r):
    return r['scene'], r['direction']


def check():
    rows = read(cache/'detector-events.csv')
    totals = read(cache/'detector-counts.csv')
    assert len(rows) == 31*2*2 and len(totals) == 12
    previous = {}
    for split in ('dev','test','lobby'):
        for r in read(evidence/f'crowd-{split}-events.csv'):
            if r['method'] == 'candidate':
                previous[key(r)] = (r['truth_ms'], r['observed_ms'])
    assert len(previous) == 34
    for split in ('development','evaluation'):
        for r in read(evidence/f'caviar-{split}.csv'):
            if r['input'] == 'cpu':
                previous[key(r)] = (r['reference_ms'], None)
    assert len(previous) == 50
    pairs = defaultdict(dict)
    sums = defaultdict(lambda: [0]*6)
    for r in rows:
        truth, observed = map(values, (r['reference_ms'],r['observed_ms']))
        assert truth == sorted(truth) and observed == sorted(observed)
        tp = count(truth, observed)
        near = sum(any(i != j and abs(a-b) <= 1200 for j,b in enumerate(truth)) for i,a in enumerate(truth))
        hit = int(r['close_hits'])
        assert 0 <= hit <= min(tp,near)
        assert [int(r[x]) for x in ('tp','fp','fn','close_labels')] == [tp,len(observed)-tp,len(truth)-tp,near]
        pair = pairs[key(r)]
        assert r['model'] not in pair
        pair[r['model']] = r
        total = sums[r['split'],r['model']]
        for i,field in enumerate(('frames','tp','fp','fn','close_hits','close_labels')):
            total[i] += (int(r['samples']) if r['direction']=='right' else 0) if i==0 else int(r[field])
    for t in totals:
        assert sums.pop((t['split'],t['model'])) == [int(t[k]) for k in ('frames','tp','fp','fn','close_hits','close_labels')]
    assert not sums
    problems = []
    for k,p in pairs.items():
        a,b = p['nano'],p['tiny']
        assert all(a[x] == b[x] for x in ('split','samples','reference_ms','close_labels'))
        if a['split']=='crowd-fresh':
            assert k not in previous
            continue
        truth, found = previous.pop(k)
        assert a['reference_ms']==truth
        if found is not None:
            assert a['observed_ms']==found, k
        if int(b['tp']) < int(a['tp']) or int(b['fp']) > int(a['fp']):
            problems.append([*k,a['tp'],b['tp'],a['fp'],b['fp']])
    assert not previous and len(pairs)==62
    with (cache/'detector-regressions.csv').open('w',newline='') as out:
        writer = csv.writer(out,lineterminator='\n')
        writer.writerow(['scene','direction','nano_tp','tiny_tp','nano_fp','tiny_fp'])
        writer.writerows(problems)
    print('Recounted all 124 directional results. Prior directions with regressions:', len(problems))
    print('REJECT Tiny' if problems else 'No directional regression. Further validation still required.')


if __name__ == '__main__':
    check()
