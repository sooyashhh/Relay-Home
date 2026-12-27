"""Recount the frozen source-time study independently. Never export raw annotations."""
import csv
import hashlib
import json
import runpy
from collections import Counter, defaultdict
from pathlib import Path

root=Path('.relay-cache/night-review')
audit=runpy.run_path('scripts/detector-audit.py')
iou=runpy.run_path('scripts/crowd-box-audit.py')['iou']
values=audit['values']
scenes={'MOT17-04-DPM':1050,'MOT17-09-DPM':525}
methods=('nano','m','tiles')


def reference(frames, direction):
    tracks=defaultdict(list)
    for i,people in enumerate(frames):
        for person in people:
            tracks[person['id']].append((i,person['x'] if direction=='right' else 1-person['x']))
    events=[]
    for track in tracks.values():
        previous=-2
        start=None
        active=False
        for i,x in track:
            if previous!=i-1:
                active=False
                start=None
            previous=i
            if x<=.45:
                active=True
            if x<.5:
                start=None
            elif active:
                if start is None:
                    start=i
                if x>=.55:
                    events.append(round(start*1000/30))
                    active=False
    return sorted(events)


def boxes(frames, samples):
    counters=defaultdict(Counter)
    for people,sample in zip(frames[::6],samples,strict=True):
        rects=[p['rect'] for p in people]
        overlap={i for i,a in enumerate(rects) if any(j!=i and iou(a,b)>=.1 for j,b in enumerate(rects))}
        small={i for i,a in enumerate(rects) if a[3]<=48}
        low={i for i,p in enumerate(people) if p['visibility']<.5}
        assert sample['tiles'][:len(sample['m'])]==sample['m']
        for method in methods:
            rem=set(range(len(people)))
            predictions=sorted((b for b in sample[method] if b['score']>=.5),key=lambda b:-b['score'])
            assert len(predictions)<=(32 if method=='tiles' else 12)
            for b in predictions:
                if not rem:
                    break
                pred=tuple(b[k] for k in ('x','y','w','h'))
                best=max(sorted(rem),key=lambda j:iou(rects[j],pred))
                if iou(rects[best],pred)>=.5:
                    rem.remove(best)
            tp=len(rects)-len(rem)
            counters[method].update(tp=tp,fp=len(predictions)-tp,fn=len(rem),
                small_hits=len(small-rem),small_labels=len(small),
                overlap_hits=len(overlap-rem),overlap_labels=len(overlap),
                low_visibility_hits=len(low-rem),low_visibility_labels=len(low))
    return counters


def main():
    for line in Path('evidence/entry/night-inputs.sha256').read_text(encoding='utf-8-sig').splitlines():
        digest,name=line.split()
        assert hashlib.sha256((root/name).read_bytes()).hexdigest()==digest
    rows=audit['read'](root/'night-events.csv')
    assert len(rows)==12
    entries={(r['scene'],r['direction'],r['method']):r for r in rows}
    fields='tp fp fn small_hits small_labels overlap_hits overlap_labels low_visibility_hits low_visibility_labels'.split()
    with (root/'night-boxes.csv').open('w',newline='') as out:
        writer=csv.writer(out,lineterminator='\n')
        writer.writerow(['scene','method',*fields])
        for name,total in scenes.items():
            frames=json.loads((root/(name+'.json')).read_text())
            data=json.loads((root/(name+'.frames')).read_text())
            assert len(frames)==total
            for direction in ('left','right'):
                truth=reference(frames,direction)
                for method in methods:
                    row=entries[name,direction,method]
                    assert values(row['reference_ms'])==truth
                    obs=values(row['observed_ms'])
                    assert obs==sorted(obs) and all(t%200==0 and 0<=t<total*1000/30 for t in obs)
                    hits=audit['count'](truth,obs)
                    assert [hits,len(obs)-hits,len(truth)-hits]==[int(row[k]) for k in ('tp','fp','fn')]
                    close=sum(any(i!=j and abs(a-b)<=1200 for j,b in enumerate(truth)) for i,a in enumerate(truth))
                    assert int(row['close_labels'])==close and 0<=int(row['close_hits'])<=min(close,hits)
            for method,counts in boxes(frames,data).items():
                line=[name,method,*(counts[k] for k in fields)]
                print(*line)
                writer.writerow(line)
    print('Verified 12 scene-direction-method rows')


if __name__=='__main__':
    main()
