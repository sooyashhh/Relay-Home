"""Independent recount. Always show every regression before considering a model change."""
import csv
import json
from pathlib import Path
from collections import defaultdict,Counter
import runpy

root=Path('.relay-cache/review')
evidence=Path('evidence/entry')
audit=runpy.run_path('scripts/detector-audit.py')
counts=audit['count']
values=audit['values']
read=audit['read']
iou=runpy.run_path('scripts/crowd-box-audit.py')['iou']
previous={(r['scene'],r['direction']):r for r in read(evidence/'detector-events.csv') if r['model']=='nano'}
rows=read(root/'review-crossings.csv')
assert len(rows)==312 and len(previous)==62
pairs=defaultdict(dict)
totals=defaultdict(Counter)
for r in rows:
    k=r['scene'],r['direction']
    method=r['method']
    assert method not in pairs[k]
    a,b=values(r['reference_ms']),values(r['observed_ms'])
    n=counts(a,b)
    assert [n,len(b)-n,len(a)-n]==[int(r[key]) for key in ('tp','fp','fn')]
    pairs[k][method]=r
    for key in ('tp','fp','fn','close_hits','close_labels'):
        totals[r['split'],method][key]+=int(r[key])
issues=[]
for k,models in pairs.items():
    base=models['nano']
    if k in previous:
        old=previous.pop(k)
        assert old['observed_ms']==base['observed_ms'] and old['reference_ms']==base['reference_ms']
    else:
        assert base['split'] in ('grenoble','lisbon')
    assert all(r['reference_ms']==base['reference_ms'] for r in models.values())
    assert not (Counter(values(base['observed_ms']))-Counter(values(models['combined']['observed_ms'])))
    for name in ['s','m','combined']:
        r=models[name]
        if int(r['tp'])<int(base['tp']) or int(r['fp'])>int(base['fp']):
            issues.append([r['split'],*k,name,base['tp'],r['tp'],base['fp'],r['fp']])
assert not previous
with (root/'review-regressions.csv').open('w',newline='') as out:
    w=csv.writer(out,lineterminator='\n')
    w.writerow(['split','scene','direction','method','nano_tp','other_tp','nano_fp','other_fp'])
    w.writerows(issues)
print('Directions with fewer hits or more extras:',dict(Counter(row[3] for row in issues)))
with (root/'review-boxes.csv').open('w',newline='') as out:
    w=csv.writer(out,lineterminator='\n')
    w.writerow(['split','method','tp','fp','fn','overlap_hits','overlap_labels','small_hits','small_labels'])
    for split in ('grenoble','lisbon'):
        labels=json.loads((root/(split+'.json')).read_text())
        results=defaultdict(list)
        for scene,frames in labels.items():
            data=json.loads((root/(scene+'.frames')).read_text())
            for people,raw in zip(frames[::5],data,strict=True):
                ref=[p['rect'] for p in people]
                overlap={i for i,a in enumerate(ref) if any(j!=i and iou(a,b)>=.1 for j,b in enumerate(ref))}
                small={i for i,a in enumerate(ref) if a[3]<=48}
                for name,pred in [('nano',raw['nano']['bodies']),('s',raw['s']),('m',raw['m'])]:
                    boxes=[tuple(b[k]*384/416 for k in ('x','y','w','h')) for b in pred if b['score']>=.5]
                    remaining=set(range(len(ref)))
                    for b in boxes:
                        if not remaining: break
                        j=max(sorted(remaining),key=lambda i:iou(ref[i],b))
                        if iou(ref[j],b)>=.5: remaining.remove(j)
                    hits=len(ref)-len(remaining)
                    results[name].append([hits,len(boxes)-hits,len(remaining),len(overlap-remaining),len(overlap),
                                          len(small-remaining),len(small)])
        for method,samples in results.items():
            row=[split,method,*map(sum,zip(*samples))]
            print(*row)
            w.writerow(row)
