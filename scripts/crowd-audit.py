"""Audit archived and new crossing comparisons independently of the TS matcher."""
from pathlib import Path
import csv
from itertools import groupby

cache = Path('.relay-cache/crowd')
evidence = Path('evidence/entry')


def values(s):
    return [int(i) for i in s.split('|') if i]


def count(a, b):
    # Ordered maximum cardinality for equal timing intervals.
    i = j = n = 0
    while i < len(a) and j < len(b):
        if b[j] < a[i]-400:
            j += 1
        elif b[j] > a[i]+1600:
            i += 1
        else:
            n += 1
            i += 1
            j += 1
    return n


def read(file):
    with file.open(newline='') as f:
        return list(csv.DictReader(f))


def audit(file, size):
    rows = read(file)
    assert len(rows) == size*4
    keys = {}
    for name, group in groupby(rows, lambda r:r['method']):
        tp = fn = fp = near = missed = 0
        for r in group:
            k = r['scene'], r['direction']
            a, b = values(r['truth_ms']), values(r['observed_ms'])
            n = count(a,b)
            assert [n,len(a)-n,len(b)-n] == [int(r[k]) for k in ('matches','misses','extra')]
            close = sum(any(i!=j and abs(x-y)<=1200 for j,y in enumerate(a)) for i,x in enumerate(a))
            assert close == int(r['close_matches'])+int(r['close_misses'])
            tp += n
            fn += len(a)-n
            fp += len(b)-n
            near += int(r['close_matches'])
            missed += int(r['close_misses'])
            if name == 'baseline':
                assert k not in keys
                keys[k] = a,n
            else:
                truth, old = keys.pop(k)
                assert truth == a
                assert n >= old, ('Lost an existing match', k)
        ratio = lambda d: round(100*tp/d,2) if d else None
        print(file.name,name,'TP',tp,'FP',fp,'FN',fn,'precision',ratio(tp+fp),'recall',ratio(tp+fn),'close',near,'of',near+missed)
    assert not keys


for split, size in [('dev',4),('test',8),('lobby',5)]:
    audit(cache/('crowd-'+split+'-events.csv'),size)
for split in ['development','evaluation']:
    old = read(evidence/('caviar-'+split+'.csv'))
    new = read(Path('.relay-cache/caviar')/(split+'-regression-events.csv'))
    for a,b in zip(old,new,strict=True):
        assert all(a[k]==b[k] for k in ('scene','direction','input','samples','reference_ms'))
        assert int(a['matched']) <= int(b['matched']) and int(a['extra']) >= int(b['extra'])
    print(split,'no lost matches or added extras per clip and direction')
