"""Prepare public CAVIAR Lisbon videos and independent annotations outside the product."""
import argparse
import hashlib
import json
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET

root = Path('.relay-cache/caviar')
base = 'https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA2/'
pins = {name: digest for digest, name in (line.split() for line in
        Path('evidence/entry/caviar-inputs.sha256').read_text().splitlines())}
cases = [('ThreePastShop', '3ps'), ('TwoEnterShop', '2es'),
         ('EnterExitCrossingPaths', 'eecp'), ('OneStopMoveNoEnter', 'osmne')]


def source(scene, name):
    path = root / name
    if not path.exists():
        with urllib.request.urlopen(base + scene + '/' + name, timeout=60) as response:
            data = response.read(40_000_000)
        if hashlib.sha256(data).hexdigest() != pins[name]:
            raise ValueError('Unexpected download for ' + name)
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != pins[name]:
        raise ValueError('Changed file ' + name)
    return path


def prepare(split):
    root.mkdir(parents=True, exist_ok=True)
    n = '1' if split == 'development' else '2'
    scenes = {}
    pairs = [(title+n+'front', 'f'+code+n+'gt.xml') for title, code in cases]
    if split.startswith('crowd-'):
        names = list(pins)
        assert len(names) == {'crowd-lobby':10,'crowd-fresh':12}.get(split,24)
        spans = {'crowd-dev':range(0,8,2),'crowd-test':range(8,24,2),'crowd-lobby':range(0,10,2),
                 'crowd-fresh':range(0,12,2)}
        pairs = [(names[i][:-4], names[i+1]) for i in spans[split]]
    for scene, annotation in pairs:
        source(scene, scene + '.mpg')
        labels = ET.parse(source(scene, annotation)).getroot()
        frames = []
        for frame in labels.findall('frame'):
            if int(frame.attrib['number']) != len(frames):
                raise ValueError('Nonconsecutive labels in ' + scene)
            people = []
            for person in frame.findall('objectlist/object'):
                box = person.find('box').attrib
                people.append(dict(id=int(person.attrib['id']), x=int(box['xc']) / 384,
                                   y=min(1, (int(box['yc']) + int(box['h']) / 2) / 288),
                                   height=int(box['h']) / 288))
            frames.append(people)
        if not frames:
            raise ValueError('No frames in ' + scene)
        scenes[scene] = frames
        print(scene, len(frames), 'annotated frames')
    (root / (split + '.json')).write_text(json.dumps(scenes, separators=(',', ':')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('split', choices=['development','evaluation','crowd-dev','crowd-test','crowd-lobby','crowd-fresh'])
    split = parser.parse_args().split
    if split.startswith('crowd-'):
        root = Path('.relay-cache/crowd')
        dataset = 'crowd'
        if split in ('crowd-lobby', 'crowd-fresh'):
            base = 'https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/'
            dataset = 'lobby'
            if split == 'crowd-fresh':
                root = Path('.relay-cache/detector-check')
                dataset = 'detector'
        pins = {name: digest for digest, name in (line.split() for line in
                Path('evidence/entry/'+dataset+'-inputs.sha256').read_text().splitlines())}
    prepare(split)
