"""Pinned noncommercial PersonPath22 evaluation only. Never ship source data."""
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import Request, urlopen
from zipfile import ZipFile

root = Path('.relay-cache/site28/pp')
base = 'https://tracking-dataset-eccv-2022.s3.amazonaws.com/dataset/'
# Byte ranges of uncompressed MP4 members in the official 12 GB videos.zip.
clips = {
    63: (5900244156, 65927681, 'df92f0e3f5917f80f9cc99db0de0e237897f55d317c9c485b974eb6f9c618ff8'),
    158: (9600515950, 21227278, '54e81996b7c9ad321f55dc54994b431a460d956c8dd9a67fd03ac15d60e64cc8'),
    163: (9803020280, 20732980, 'e3b6bf434eb6979d35ace2820e233d40b090aa522a25e55a03993de1595f11e5'),
    205: (10986950417, 12877806, '76b9e80836f9df7de320d6912438a259bf50f2b318972a3a0baa0da8bb56a9bd'),
}


night_clips = {
    169: (9992943551, 28800882, 'c43ce30dc4325c985b5bdd9c89535b5a7cdc0c9f02003e3fde6a8d5b63e72416'),
    170: (10021744480, 26818618, 'f9b1665830df03f6e555cb6f2a3e29921d9afd386ab0084df72b0ec9e7eb544c'),
    173: (10106448333, 13981939, '1aa0f9b17225c9adfebad0eda0f0da513f3990599b2e6853b4b5ffe4a72f7aa6'),
}


low_light = {
    157: (9575500793, 25015110, 'f3386a87368c0be78caf7b1c8d75f4d28fbf0335e22e0960d3365b263b56f4cb'),
    195: (10656739002, 15824167, 'e8d1a8a20834edcf787455fea36eed882b87e417b331b616cce3eee8760a2bb5'),
    196: (10672563216, 6640157, '56b2d60889ae83575ac2088242fd059b6023c1a03e76680d3e3bee9b60f9c56d'),
    222: (11810902013, 7766775, '17cbe951d648c46b6689bea621fcd7609f42147d8882ee4c3a40905a462684bf'),
}


def checked(name, size, digest, start=None):
    path = root/name
    if not path.exists():
        if '--fetch' not in sys.argv:
            raise FileNotFoundError(f'Missing {name}. Read evidence/entry/personpath.md before --fetch')
        if start is None:
            req = Request(base+'annotation/'+name)
        else:
            span = f'{start}-{start+size-1}'
            req = Request(base+'raw_data/videos.zip', headers={'Range': 'bytes='+span,
                          'If-Match': '"637e9940f6407010a068fd95949a7d4a-1460"'})
        with urlopen(req, timeout=180) as response:
            if start is not None and (response.status != 206 or
                    response.headers['Content-Range'] != 'bytes '+span+'/12244881784'):
                raise ValueError('Unexpected archive range')
            data = response.read(size+1)
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError('Unexpected download '+name)
        with path.open('xb') as out:
            out.write(data)
    if path.stat().st_size != size or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError('Unexpected local file '+name)
    return path


def prepare(selection=clips):
    root.mkdir(exist_ok=True, parents=True)
    split = checked('splits.json', 6888, '2b5ab59119be4c979f1fa97522410ddbf3a60b954ec8e434e2c0402499a46b8c')
    groups = json.loads(split.read_bytes())
    archive = checked('anno_amodal.zip', 11246947, '14156a6f9736bcbc149cfb66ff355423e1c40e06ad6f0fbfdb6ad4687d5dd04f')
    with ZipFile(archive) as z:
        for key, (offset, size, digest) in selection.items():
            name = f'uid_vid_{key:05d}.mp4'
            group = 'train' if selection is low_light and key in (157, 195, 196) else 'test'
            assert name in groups[group]
            checked(name, size, digest, offset)
            data = json.loads(z.read('anno_amodal_2022/'+name+'.json'))
            meta = data['metadata']
            assert meta['data_path'] == name and meta['resolution'] == dict(width=1920, height=1080)
            # The publisher rounds source indices to the 5 Hz grid. A forced
            # last-frame annotation outside that grid is not another 200 ms.
            total, fps = int(meta['number_of_frames']), meta['fps']
            grid = [round(i*fps/5) for i in range(total) if round(i*fps/5) < total]
            observed = {e['blob']['frame_idx'] for e in data['entities']}
            assert set(grid) <= observed <= set(grid) | {total-1}
            tracks = {i: [] for i in grid}
            for e in data['entities']:
                tags, i = e['labels'], e['blob']['frame_idx']
                if i not in tracks or 'person' not in tags or 'person_in_vehicle' in tags:
                    continue
                x, y, w, h = e['bb']
                assert w > 0 and h > 0
                tracks[i].append(dict(id=e['id'], x=(x+w/2)/1920, y=(y+h)/1080, height=h/1080,
                                      rect=[v*416/1920 for v in (x+w/2, y+h/2, w, h)],
                                      hidden='fully_occluded' in tags,
                                      severe='severly_occluded_person' in tags))
            for people in tracks.values():
                assert len(people) == len({p['id'] for p in people})
            scene = dict(name=name, indices=grid, truth=list(tracks.values()))
            (root/f'pp{key}.json').write_text(json.dumps(scene))
            print(name, len(grid), 'labelled frames')


if __name__ == '__main__':
    prepare(low_light if '--low-light' in sys.argv else night_clips if '--tracks' in sys.argv else clips)
