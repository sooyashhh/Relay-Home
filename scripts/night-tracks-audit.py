"""Recount without feeding reference IDs into the live tracker. Publish only counts."""
from collections import Counter
import csv
import json
import runpy
from pathlib import Path
from personpath import night_clips, prepare, root

night = runpy.run_path('scripts/night-audit.py')
audit, iou, values = night['audit'], night['iou'], night['values']
fields = ('tp fp fn small_hits small_labels overlap_hits overlap_labels links wrong_links '
          'possible_links overlap_links possible_overlap_links').split()


def measure(truth, detections, include_weak):
    totals = Counter()
    last = {}
    previous_visible = set()
    for people, boxes in zip(truth, detections, strict=True):
        labels = {p['id']: p['rect'] for p in people if not p['hidden']}
        overlap = {i for i,a in labels.items() if any(i != j and iou(a,b) >= .1 for j,b in labels.items())}
        small = {i for i,a in labels.items() if a[3] <= 48}
        free = set(labels)
        matches = {}
        predictions = [b for b in boxes if include_weak or not b['tentative']]
        # A baseline display box takes priority over any continuation.
        for b in sorted(predictions, key=lambda b: -b['score']):
            if not free:
                break
            rect = tuple(b[k] for k in ('x','y','w','h'))
            key = max(sorted(free), key=lambda j: iou(labels[j],rect))
            if iou(labels[key],rect) >= .5:
                matches[b['track']] = key
                free.remove(key)
        aligned = matches.keys() & last.keys()
        correct = {matches[k] for k in aligned if last[k] == matches[k]}
        totals.update(tp=len(matches), fp=len(predictions)-len(matches), fn=len(free),
                      small_hits=len(small-free), small_labels=len(small),
                      overlap_hits=len(overlap-free), overlap_labels=len(overlap),
                      links=len(correct), wrong_links=len(aligned)-len(correct),
                      possible_links=len(previous_visible & labels.keys()),
                      overlap_links=len(correct & overlap),
                      possible_overlap_links=len(previous_visible & overlap))
        previous_visible, last = set(labels), matches
    return totals


def verify(scene, method, truth, frames, tracks):
    recent = {}
    for i,(frame, current) in enumerate(zip(frames, tracks, strict=True)):
        baseline = frame[method]
        support = frame['support' if method == 'nano' else 'mSupport']
        assert len(baseline) <= len(current) <= 12
        assert len(set(b['track'] for b in current)) == len(current)
        for index, b in enumerate(current):
            original = {k:v for k,v in b.items() if k not in ('track','tentative')}
            strong = recent.setdefault(b['track'], [])
            if index < len(baseline):
                assert original == baseline[index] and not b['tentative'] and b['score'] >= .48
                strong.append(i)
            else:
                assert b['tentative'] and original in support and .2 <= b['score'] < .48
                assert len(strong) >= 2 and 0 < i-strong[-1] <= 3
                assert strong[-1]-strong[-2] <= 3
    assert len(tracks) == len(truth), scene


def main():
    prepare(night_clips)
    rows = audit['read'](root/'night-tracks-events.csv')
    events = {(r['scene'],r['direction'],r['method']): r for r in rows}
    assert len(events) == len(rows) == 12
    result = []
    scores = {}
    for clip in night_clips:
        scene = f'pp{clip}'
        truth = json.loads((root/(scene+'.json')).read_bytes())['truth']
        frames = json.loads((root/(scene+'.frames')).read_bytes())
        for method in ('nano','m'):
            for direction in ('left','right'):
                row = events[scene,direction,method]
                expected = night['reference'](truth,direction,5)
                assert values(row['reference_ms']) == expected
                obs = values(row['live_ms'])
                assert obs == sorted(obs) and all(0 <= t < len(truth)*200 and t%200 == 0 for t in obs)
                tp = audit['count'](expected,obs)
                assert [tp,len(obs)-tp,len(expected)-tp] == [int(row[k]) for k in ('tp','fp','fn')]
            tracks = json.loads((root/(scene+'-'+method+'.tracks')).read_bytes())
            verify(scene,method,truth,frames,tracks)
            for enhanced in (False,True):
                c = measure(truth,tracks,enhanced)
                scores[clip,method,enhanced] = c
                result.append([scene,method,'continued' if enhanced else 'original',*(c[k] for k in fields)])
    with (root/'night-tracks-counts.csv').open('w',newline='') as out:
        writer = csv.writer(out,lineterminator='\n')
        writer.writerow(['scene','method','display',*fields])
        writer.writerows(result)
    for suffix in ('events','counts'):
        name = f'night-tracks-{suffix}.csv'
        assert (root/name).read_text() == (Path('evidence/entry')/name).read_text(), name + ' drift'
    def total(method, enhanced, clips):
        return sum((scores[i,method,enhanced] for i in clips),Counter())
    def precision(c):
        return c['tp']/(c['tp']+c['fp'])
    for method in ('nano','m'):
        before, after = [total(method,flag,night_clips) for flag in (False,True)]
        old, new = [total(method,flag,[169,170]) for flag in (False,True)]
        for label,c in zip(('night original','night continued','all original','all continued'),(old,new,before,after)):
            print(method,label,*(c[k] for k in fields))
        assert new['tp'] > old['tp'] and new['links'] > old['links']
        assert after['overlap_hits'] > before['overlap_hits'] and precision(after) >= precision(before)-.02
    print('PASS independent frame provenance, night gains, overlap, precision and 12 crossing recounts')


if __name__ == '__main__':
    main()
