"""Fixed, clip-disjoint follow-up sets. Store only hashes and measurements in Git."""
from pathlib import Path
import hashlib
import json
import urllib.request
import xml.etree.ElementTree as ET
import sys
import configparser
import subprocess
import zipfile
import re

root = Path('.relay-cache/review')
root.mkdir(parents=True, exist_ok=True)
evidence = Path('evidence/entry')
scenes = {
    'grenoble': [('Browse1','br1gt'), ('Browse2','br2gt'), ('LeftBag','lb1gt'), ('LeftBox','lbgt')],
    'lisbon': [('OneStopEnter1front','fose1gt'), ('OneStopMoveEnter1front','fosme1gt'),
               ('OneStopNoEnter1front','fosne1gt'), ('ShopAssistant1front','fsa1gt')]
}
weights = {'s':'c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063',
           'm':'21ff6cfdeb53b013bac2249599e55f00bff3cfdfdab37ed7a4620818c1d15b3f'}


def get(name, url, expected=None, limit=40000000, folder=root):
    path = folder/name
    if not path.exists():
        with urllib.request.urlopen(url,timeout=240) as response:
            blob = response.read(limit+1)
    else:
        blob = path.read_bytes()
    digest = hashlib.sha256(blob).hexdigest()
    if len(blob)>limit or len(blob)<1000 or (expected and digest!=expected):
        raise ValueError('Unexpected input '+name)
    if not path.exists():
        path.write_bytes(blob)
    return digest


def prepare():
    for model,digest in weights.items():
        name = 'yolox_'+model+'.onnx'
        get(name,'https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/'+name,digest,110000000)
    manifest = evidence/'review-inputs.sha256'
    pins = {n:h for h,n in (l.split() for l in manifest.read_text().splitlines())} if manifest.exists() else {}
    previous = {n.removesuffix('cor.mpg').removesuffix('front.mpg') for path in evidence.glob('*-inputs.sha256')
                if path!=manifest for line in path.read_text().splitlines() if line.endswith('.mpg')
                for n in [line.split()[1]]}
    found = []
    for site,pairs in scenes.items():
        samples = {}
        for scene,xml in pairs:
            assert (scene+'.mpg').removesuffix('front.mpg') not in previous
            base = 'https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA'+('1' if site=='grenoble' else '2')+'/'+scene+'/'
            for f in (scene+'.mpg',xml+'.xml'):
                digest = get(f,base+f,pins[f] if pins else None)
                found.append(digest+'  '+f)
            frames = ET.parse(root/(xml+'.xml')).getroot().findall('frame')
            assert frames and all(int(f.attrib['number'])==i for i,f in enumerate(frames))
            samples[scene]=[[
                dict(id=int(obj.attrib['id']), x=int(box['xc'])/384,
                     y=min(1,(int(box['yc'])+int(box['h'])/2)/288),height=int(box['h'])/288,
                     rect=[int(box[k]) for k in ('xc','yc','w','h')])
                for obj in frame.findall('objectlist/object') for box in [obj.find('box').attrib]]
                for frame in frames]
            print(scene,len(frames),'frames',flush=True)
        (root/(site+'.json')).write_text(json.dumps(samples))
    if pins:
        assert manifest.read_text().splitlines()==found
    else:
        (root/'review-inputs.sha256').write_text('\n'.join(found)+'\n')


def sequence_key(name):
    # MOT17 republishes MOT16 scenes with three detector suffixes.
    found = re.search(r'MOT1[67]-(\d\d)(?=-|\.|$)', name, re.I)
    if found:
        return 'mot-'+found.group(1)
    return re.sub(r'(front|cor)$','',Path(name).stem.lower())


def prepare_night(motion=False):
    folder=Path('.relay-cache/night-review')
    folder.mkdir(parents=True,exist_ok=True)
    pins=evidence/('motion-inputs.sha256' if motion else 'night-inputs.sha256')
    names=['MOT20-01','MOT20-03'] if motion else ['MOT17-04-DPM','MOT17-09-DPM']
    labels='MOT20Labels.zip' if motion else 'MOT17Labels.zip'
    old=[line.split() for p in evidence.glob('*-inputs.sha256') if p!=pins
         for line in p.read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    keys={sequence_key(n) for n in names}
    assert len(keys)==len(names) and keys.isdisjoint(sequence_key(pair[-1]) for pair in old)
    sources=dict((name,digest) for digest,name in (s.split() for s in pins.read_text(encoding='utf-8-sig').splitlines()))
    assert set(sources)=={name+'-raw.mp4' for name in names}|{labels}
    assert len(set(sources.values()))==3 and set(sources.values()).isdisjoint(pair[0] for pair in old)
    for file,digest in sources.items():
        group='data/' if file.endswith('zip') else 'sequenceVideos/'
        get(file,'https://motchallenge.net/'+group+file,digest,40000000,folder)
    get('yolox_m.onnx','https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_m.onnx',
        weights['m'],110000000)
    with zipfile.ZipFile(folder/labels) as archive:
        for name,total in zip(names,[429,2405] if motion else [1050,525],strict=True):
            prefix=('MOT20Labels/' if motion else '')+'train/'+name+'/'
            rate=25 if motion else 30
            width,height=(1173,880) if name=='MOT20-03' else (1920,1080)
            scaled=round(416*height/width)
            info=configparser.ConfigParser()
            info.read_string(archive.read(prefix+'seqinfo.ini').decode())
            meta=info['Sequence']
            assert meta['name']==name and [int(meta[k]) for k in ('frameRate','seqLength','imWidth','imHeight')]==[rate,total,width,height]
            stream=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
                '-show_entries','stream=width,height,nb_frames,avg_frame_rate','-of','json',folder/(name+'-raw.mp4')]))['streams'][0]
            assert (stream['width'],stream['height'],int(stream['nb_frames']),stream['avg_frame_rate'])==(width//2,height//2,total,str(rate)+'/1')
            frames=[[] for _ in range(total)]
            seen=set()
            for line in archive.read(prefix+'gt/gt.txt').decode().splitlines():
                i,ident,x,y,w,h,enabled,kind,visibility=map(float,line.split(','))
                if enabled!=1 or kind!=1:
                    continue
                assert 1<=i<=total and i.is_integer() and ident.is_integer() and (i,ident) not in seen
                assert min(w,h)>0 and 0<=visibility<=1
                seen.add((i,ident))
                cx,cy=x-1+w/2,y-1+h/2
                frames[int(i)-1].append(dict(id=int(ident),x=cx/width,y=(cy+h/2)/height,height=h/height,
                    rect=[cx*416/width,cy*scaled/height,w*416/width,h*scaled/height],visibility=visibility))
            assert seen
            (folder/(name+'.json')).write_text(json.dumps(frames,separators=(',',':')))
            print(name,total,'frames',len(seen),'pedestrian annotations')


if __name__=='__main__':
    if sys.argv[1:] in (['--night'],['--motion']):
        prepare_night(sys.argv[1]=='--motion')
    elif len(sys.argv)==1:
        prepare()
    else:
        raise SystemExit('Expected no arguments, --night or --motion')
