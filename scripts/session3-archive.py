"""Package only reviewed local outputs. Never traverse a user-data directory."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import json
import sys

folder=Path('deliverables/session-3')
name=sys.argv[1] if len(sys.argv)>1 else 'Session-3'
assert name.replace('-','').isalnum()
dest=Path('deliverables')/('RelayHome-'+name+'.zip')
phone=name=='Phone' or name.startswith('Phone-')
tracking=name=='Phone-Tracking' or name.startswith('Phone-Tracking-')
crowd=name=='Phone-Tracking-Crowd' or name.startswith('Phone-Tracking-Crowd-')
wifi=phone or name=='WiFi' or name.startswith('WiFi-')
app=Path('.relay-cache/one-click')/('Relay Home Phone.exe' if phone else 'Relay Home WiFi.exe' if wifi else 'Relay Home Session 3.exe')
apk=Path('apps/android/android/app/build/outputs/apk/debug/app-debug.apk')
files={app.name:app,app.name+'.sha256':Path(str(app)+'.sha256'),
       'Optional Android/Relay Home debug.apk':apk,'START HERE.txt':Path('deliverables/phone/START-HERE.md') if phone else Path('deliverables/wifi/START-HERE.md') if wifi else folder/'START-HERE.md'}
if wifi:
    with ZipFile(app.parent/'payload.zip') as payload:
        if phone:
            assert b'phoneStart' in payload.read('demo.cjs')
            if tracking:
                assert b'tracker?.interrupt()' in payload.read('demo.cjs')
            if crowd:
                assert b'trackingFeet' in payload.read('demo.cjs') and b'personBoxes' in payload.read('vision.cjs')
                assert not any(p.lower().endswith(('.mpg','.mp4','.webm','mediamtx.exe')) for p in payload.namelist())
            assert any(b'Use this phone as a camera' in payload.read(p) for p in payload.namelist() if p.startswith('apps/web/dist/home/assets/index-') and p.endswith('.js'))
        assert payload.read('notices.txt')==(app.parent/'notices.txt').read_bytes()
        assert b'jsqr 1.4.0' in payload.read('notices.txt')
        assert any(p.startswith('apps/web/dist/home/assets/jsQR-') for p in payload.namelist())
        assert len([p for p in payload.namelist() if p.startswith('decoder/')])==9
        assert payload.read('decoder/ffmpeg.exe')==(app.parent/'decoder/ffmpeg.exe').read_bytes()
        assert not any(p.lower().endswith(('.pem','.cer','.dpapi','.pfx','.sealed','.key')) for p in payload.namelist())
    files['Licenses/FFmpeg-LGPL-3.txt']=Path('.relay-cache/one-click/decoder/LICENSE.txt')
    files['Licenses/Runtime notices.txt']=Path('.relay-cache/one-click/notices.txt')
for f in ['Engineering-report.docx','Engineering-report.pdf','Research-paper.docx','Research-paper.pdf','Relay-Home-viva.pptx','results.json']:
    files['deliverables/session-3/'+f]=folder/f
for f in ['examiner.md','hub-camera.md','session-2.md','session-3-results.md','synthetic-policy.md',
          'tracking-baseline.csv','tracking-session3.csv','synthetic-policy-trials.csv','policy-session3.csv']:
    files['evidence/entry/'+f]=Path('evidence/entry')/f
for f in ['TEST_RESULTS.md','KNOWN_ISSUES.md','THIRD_PARTY_NOTICES.md','ARCHITECTURE.md','deliverables/session-3/START-HERE.md']:
    if not wifi or 'START-HERE' not in f:files[f]=Path(f)
if tracking:
    study=Path('evidence/entry')
    frozen={
        'caviar-development.csv':'f77595696e469f23825a2e81df97b46eca3d35efd7d64e770e83f6ed57afd33e',
        'caviar-development-center.csv':'ac349a099d44eec091a4ab4fd1d1be297dd909f17f8461d38818b1231d80df02',
        'caviar-evaluation.csv':'7ae1030edbd501818744d2d0766a791f7ac9919dfa1cf6921535eccd679aab1f',
    }
    for f,expected in frozen.items():
        assert sha256((study/f).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected
    for f in ['caviar-study.md','caviar-inputs.sha256',*frozen]:
        files['evidence/entry/'+f]=study/f
if crowd:
    for f in ['crowd-inputs.sha256','lobby-inputs.sha256','crowd-first-attempt.csv',
              'detector-inputs.sha256','detector-counts.csv','detector-events.csv','detector-regressions.csv',
              'detector-study.md','hannover-boxes.csv',
              'crowd-dev-events.csv','crowd-test-events.csv','crowd-lobby-events.csv','crowd-study.md','crowd-boxes.csv',
              'cctv-endurance.md','cctv-endurance.json','cctv-codec.csv','cctv-public.json','cctv-suite.md','cctv-performance.md','cctv-metrics.json']:
        files['evidence/entry/'+f]=study/f
    for report in ['cctv-metrics.json','cctv-endurance.json']:
        metrics=json.loads((study/report).read_text())
        assert metrics['physical'] is False and metrics['log'][-1]['event']=='passed'
        assert all('dir' not in event for event in metrics['log'])
    assert metrics['seconds']==1800
def digest(file):
    with file.open('rb') as h:
        d=sha256()
        for b in iter(lambda:h.read(1024*1024),b''):d.update(b)
        return d.hexdigest()
assert digest(app)==Path(str(app)+'.sha256').read_text().strip().lower()
for f,expected in json.loads((folder/'results.json').read_text())['sha256_lf'].items():
    assert sha256((Path('evidence/entry')/f).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected
hashes={k:digest(p) for k,p in files.items()}
with ZipFile(dest,'x',compression=ZIP_STORED) as zipfile:
    for k,f in files.items():zipfile.write(f,k)
    zipfile.writestr('SHA256SUMS.txt',''.join(v+'  '+k+'\n' for k,v in hashes.items()))
with ZipFile(dest) as check:
    assert check.testzip() is None and set(check.namelist())==set(files)|{'SHA256SUMS.txt'}
    for k,h in hashes.items():
        assert sha256(check.read(k)).hexdigest()==h
    print('Archive verified',len(check.namelist()),dest.stat().st_size)
value=digest(dest)
Path(str(dest)+'.sha256').write_text(value+'\n')
print(dest,value)
