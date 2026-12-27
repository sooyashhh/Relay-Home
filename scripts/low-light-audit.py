"""Independent aggregate audit of the four fixed low-light views."""
from collections import Counter
import csv
import json
from pathlib import Path
import runpy
from personpath import root, low_light, prepare

study = runpy.run_path('scripts/night-tracks-audit.py')
audit, night, fields = (study[k] for k in ('audit','night','fields'))
prepare(low_light)
rows = audit['read'](root/'low-light-events.csv')
events = {(r['scene'],r['direction'],r['method']): r for r in rows}
assert len(rows) == len(events) == 16
result = []
totals = {}
for clip in low_light:
    scene = f'pp{clip}'
    truth = json.loads((root/(scene+'.json')).read_bytes())['truth']
    frames = json.loads((root/(scene+'.frames')).read_bytes())
    for method in ('nano','m'):
        for direction in ('left','right'):
            row = events[scene,direction,method]
            reference = night['reference'](truth,direction,5)
            assert study['values'](row['reference_ms']) == reference
            obs = study['values'](row['live_ms'])
            assert obs == sorted(obs) and all(t%200 == 0 and 0 <= t < len(frames)*200 for t in obs)
            hits = audit['count'](reference,obs)
            assert [hits,len(obs)-hits,len(reference)-hits] == [int(row[k]) for k in ('tp','fp','fn')]
        tracks = json.loads((root/(scene+'-'+method+'.tracks')).read_bytes())
        base = [[b for b in frame if b['track']>0] for frame in tracks]
        study['verify'](scene,method,truth,frames,base)
        for current, original, frame in zip(tracks,base,frames,strict=True):
            assert current[:len(original)] == original and len(current)<=12
            for b in current[len(original):]:
                assert method=='m' and b['tentative'] and .2<=b['score']<.48
                assert {k:v for k,v in b.items() if k not in ('tentative','track')} in frame['mSupport']
        for label, observations in [('deployed',base)]+([('second',tracks)] if method=='m' else []):
            c = study['measure'](truth,observations,True)
            totals[clip,method,label]=c
            if label=='second':
                before=totals[clip,method,'deployed']
                assert c['tp']>=before['tp'] and c['links']>=before['links']
            result.append([scene,method,label,*(c[k] for k in fields)])
            print(scene,method,label,c['tp'],c['fp'],c['fn'],c['small_hits'],c['links'],c['wrong_links'])
with (root/'low-light-counts.csv').open('w',newline='') as out:
    writer=csv.writer(out,lineterminator='\n')
    writer.writerow(['scene','method','display',*fields])
    writer.writerows(result)
for kind in ['counts','events']:
    name='low-light-'+kind+'.csv'
    archived=Path('evidence/entry')/name
    if archived.exists():
        assert archived.read_text()==(root/name).read_text(), name+' drift'
a,b=[sum((totals[i,'m',variant] for i in (157,195)),Counter()) for variant in ('deployed','second')]
def precision(c):
    return c['tp']/(c['tp']+c['fp'])
print('Night',a,b)
print('Promotion gate',b['tp']>a['tp'] and precision(b)>=precision(a)-.01 and b['wrong_links']<=a['wrong_links'])
