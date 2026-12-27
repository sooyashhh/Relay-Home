"""Compare fixed official YOLOX weights on recorded clips in separate CPU processes."""
from pathlib import Path
from hashlib import sha256
from time import monotonic
from urllib.request import urlopen
import json
import subprocess
import sys

cache = Path('.relay-cache/detector-check')
cache.mkdir(parents=True, exist_ok=True)
tiny = cache/'yolox_tiny.onnx'
digest = '427cc366d34e27ff7a03e2899b5e3671425c262ea2291f88bb942bc1cc70b0f7'
if not tiny.exists():
    with urlopen('https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_tiny.onnx',
                 timeout=120) as response:
        data = response.read(20219663)
    if sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected weights')
    tiny.write_bytes(data)
if sha256(tiny.read_bytes()).hexdigest() != digest:
    raise ValueError('Unexpected cached model')
target = cache/'tiny/apps/vision/person.onnx'
target.parent.mkdir(parents=True, exist_ok=True)
if not target.exists():
    target.write_bytes(tiny.read_bytes())
tsx = ['node', 'node_modules/tsx/dist/cli.mjs']
timings = {}
for split in ['development', 'evaluation', 'crowd-dev', 'crowd-test', 'crowd-lobby', 'crowd-fresh']:
    subprocess.run([sys.executable, 'scripts/caviar.py', split], check=True)
    for model in ['nano', 'tiny']:
        start = monotonic()
        subprocess.run(tsx+['scripts/caviar-inference.ts', split, '--study-'+model], check=True)
        timings[split+'-'+model] = round(monotonic()-start, 3)
        print(split, model, timings[split+'-'+model], 's including decoding', flush=True)
        (cache/'times.json').write_text(json.dumps(timings, indent=2))
subprocess.run(tsx+['scripts/detector-score.ts'], check=True)
