"""Paired fixed detector scoring. No tuning or use of label IDs."""
import csv
import json
from pathlib import Path
import runpy
import subprocess

root = Path('.relay-cache/icsens')
iou = runpy.run_path('scripts/crowd-box-audit.py')['iou']
samples = json.loads((root/'frames.json').read_text())
assert len(samples)==40
rows = []
for model in ('nano','tiny'):
    subprocess.run(['node','node_modules/tsx/dist/cli.mjs','scripts/hannover-infer.ts',model],check=True)
    predictions = json.loads((root/f'{model}.json').read_text())
    totals = []
    for sample, out in zip(samples,predictions,strict=True):
        assert sample['seq']==out['seq'] and sample['index']==out['index']
        w,h = sample['width'],sample['height']
        sx,sy = w/416,h/round(416*h/w)
        ref = [r[:4] for r in sample['refs']]
        occluded = {i for i,r in enumerate(sample['refs']) if r[4]>0}
        overlapping = {i for i,r in enumerate(ref) if any(i!=j and iou(r,p)>=.10 for j,p in enumerate(ref))}
        remaining = set(range(len(ref)))
        for b in out['boxes']:
            if not remaining:
                break
            box = (b['x']*sx,b['y']*sy,b['w']*sx,b['h']*sy)
            best = max(sorted(remaining),key=lambda i:iou(box,ref[i]))
            if iou(box,ref[best])>=.50:
                remaining.remove(best)
        tp = len(ref)-len(remaining)
        counts = [tp,len(out['boxes'])-tp,len(remaining),len(overlapping-remaining),len(overlapping),
                  len(occluded-remaining),len(occluded)]
        totals.append(counts)
        rows.append([model,sample['seq'],sample['index'],sample['sha256'],*counts])
    result = list(map(sum,zip(*totals)))
    tp,fp,fn,a,b,c,d = result
    print(model,result,f'P {tp/(tp+fp):.2%} R {tp/(tp+fn):.2%} overlap {a/b:.2%} occluded {c/d:.2%}')
    rows.append([model,'TOTAL','','',*result])
with (root/'hannover-boxes.csv').open('w',newline='') as f:
    writer = csv.writer(f,lineterminator='\n')
    writer.writerow(['model','sequence','frame','png_sha256','tp','fp','fn','overlap_hits','overlap_labels',
                     'occluded_hits','occluded_labels'])
    writer.writerows(rows)
