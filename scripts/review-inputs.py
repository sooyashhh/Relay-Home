"""Fixed, clip-disjoint follow-up sets. Store only hashes and measurements in Git."""
from pathlib import Path
import hashlib
import json
import urllib.request
import xml.etree.ElementTree as ET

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


def get(name, url, expected=None, limit=40000000):
    path = root/name
    if not path.exists():
        with urllib.request.urlopen(url,timeout=120) as response:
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


if __name__=='__main__':
    prepare()
