"""Prepare only public fixtures. No connection to a real camera or production database."""
from pathlib import Path
from hashlib import sha256
import subprocess
import shutil
import urllib.request
import sys
from windows.decoder import prepare

root = Path('.relay-cache/crowd')
root.mkdir(exist_ok=True, parents=True)
# Keep the verified decoder in the test cache, independent of any release
# build and of the installed Windows application.
tools = root / 'tools'
tools.mkdir(exist_ok=True)
archive = Path('.relay-cache/one-click/ffmpeg-lan.zip')
if archive.exists() and not (tools/'ffmpeg-lan.zip').exists():
    shutil.copyfile(archive,tools/'ffmpeg-lan.zip')
list(prepare(tools))
subprocess.run([sys.executable, 'scripts/caviar.py', 'crowd-dev'], check=True)
night = root / 'night.webm'
if not night.exists():
    url = 'https://upload.wikimedia.org/wikipedia/commons/c/c9/Venice_at_night.webm'
    req = urllib.request.Request(url, headers={'User-Agent': 'RelayHomeResearch/1.0 (https://github.com/sooyashhh/Relay-Home)',
                                               'Range': 'bytes=0-25165823'})
    with urllib.request.urlopen(req, timeout=90) as response:
        sample = response.read(25165824)
    if sha256(sample).hexdigest() != '2db21c559e956e617d4482c4c8c14f4fa4112369fdbbecad32855af729f36ba4':
        raise ValueError('Unexpected night sample')
    night.write_bytes(sample)
if sha256(night.read_bytes()).hexdigest() != '2db21c559e956e617d4482c4c8c14f4fa4112369fdbbecad32855af729f36ba4':
    raise ValueError('Night recording digest changed')

def encode(name, source, filters, fps, rate, hevc=False):
    target = root / (name+'.mp4')
    args = ['ffmpeg','-nostdin','-v','error','-y','-i',str(source),'-an',
            '-vf',filters+',fps='+str(fps),'-pix_fmt','yuv420p','-c:v','libx265' if hevc else 'libx264',
            '-preset','ultrafast','-g',str(fps),'-bf','0','-threads','2','-b:v',rate]
    if hevc:
        args += ['-x265-params','pools=2:frame-threads=1:log-level=error']
    subprocess.run(args+[str(target)],check=True)

scene = root / 'OneShopOneWait1front.mpg'
clip = 'trim=start_frame=300:end_frame=950,setpts=N/(25*TB)'
encode('entrance',scene,clip+',scale=640:480',15,'900k')
encode('dim',scene,clip+',scale=960:720,eq=brightness=-0.19:contrast=0.82:saturation=0.35',10,'420k',True)
encode('night',night,'trim=end_frame=375,setpts=N/(25*TB),scale=1280:720',12,'750k')
encode('presence',Path('.relay-cache/rtsp27/person.png'),'scale=416:416,loop=loop=119:size=1:start=0,setpts=N/(8*TB)',8,'250k')
