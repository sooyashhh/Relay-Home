"""Post-hoc detector diagnostic, separate from the crossing scores. No tracker tuning."""
import csv
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

cache = Path('.relay-cache/crowd')
evidence = Path('evidence/entry')


def iou(a, b):
    x, y, w, h = a
    u, v, s, t = b
    dx = max(0, min(x+w/2, u+s/2) - max(x-w/2, u-s/2))
    dy = max(0, min(y+h/2, v+t/2) - max(y-h/2, v-t/2))
    union = w*h + s*t - dx*dy
    return dx*dy/union if union else 0


def strong(raw):
    # Same strong boxes in both trackers. Weaker proposals sort after these.
    kept = []
    for p in sorted(raw, key=lambda item: -item['score']):
        if p['score'] < .50:
            break
        b = tuple(p[k]*384/416 for k in ('x', 'y', 'w', 'h'))
        if all(iou(b, a) <= .45 for a in kept):
            kept.append(b)
        if len(kept) == 12:
            break
    return kept


def score(ref, boxes):
    overlap = {i for i, a in enumerate(ref)
               if any(i != j and iou(a, b) >= .10 for j, b in enumerate(ref))}
    free = set(range(len(ref)))
    for b in boxes:
        if not free:
            break
        best = max(sorted(free), key=lambda j: iou(ref[j], b))
        if iou(ref[best], b) >= .50:
            free.remove(best)
    tp = len(ref)-len(free)
    return tp, len(boxes)-tp, len(free), len(overlap-free), len(overlap)


def audit():
    assert score([(5, 5, 8, 8)]*2, [(5, 5, 8, 8)]) == (1, 0, 1, 1, 2)
    assert score([], [(5, 5, 8, 8)]) == (0, 1, 0, 0, 0)
    inputs = {}
    for name in ('crowd', 'lobby'):
        lines = (evidence/f'{name}-inputs.sha256').read_text(encoding='utf-8-sig').splitlines()
        for film, labels in zip(lines[::2], lines[1::2], strict=True):
            digest, xml = labels.split()
            data = (cache/xml).read_bytes()
            assert hashlib.sha256(data).hexdigest() == digest
            inputs[Path(film.split()[1]).stem] = ET.fromstring(data).findall('frame')[::5]
    rows = []
    for split in ('dev', 'test', 'lobby'):
        scenes = json.loads((cache/f'crowd-{split}-detections.json').read_text())
        counts = []
        for scene, frames in scenes.items():
            samples = []
            for frame, raw in zip(inputs.pop(scene), frames, strict=True):
                ref = [tuple(float(box.attrib[k]) for k in ('xc', 'yc', 'w', 'h'))
                       for box in frame.findall('objectlist/object/box')]
                samples.append(score(ref, strong(raw)))
            counts.append([len(frames), *map(sum, zip(*samples))])
            rows.append([split, scene, *counts[-1]])
        total = list(map(sum, zip(*counts)))
        rows.append([split, 'TOTAL', *total])
        _, tp, fp, fn, hits, overlaps = total
        print(split, total, f'P {tp/(tp+fp):.2%} R {tp/(tp+fn):.2%} overlapping R {hits/overlaps:.2%}')
    assert not inputs
    with (cache/'crowd-boxes.csv').open('w', newline='') as out:
        writer = csv.writer(out, lineterminator='\n')
        writer.writerow(['split', 'scene', 'frames', 'tp', 'fp', 'fn', 'overlap_hits', 'overlap_labels'])
        writer.writerows(rows)


if __name__ == '__main__':
    audit()
