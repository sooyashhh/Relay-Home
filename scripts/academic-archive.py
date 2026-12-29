"""Build a local academic candidate from reviewed assets, then verify an extracted copy."""
from hashlib import sha256
from pathlib import Path, PurePosixPath
import argparse
from tempfile import mkdtemp
from contextlib import nullcontext
import re
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

CACHE = Path('.relay-cache/academic-rc')
HUB = CACHE / 'Relay Home Academic RC.exe'
ANDROID = 'Optional Android/Relay Home debug.apk'
PREVIOUS = Path('deliverables/RelayHome-Phone-Tracking-Crowd.zip')
DOCS = Path('deliverables/academic-29')
SUPPORT = {
    'node.exe', 'NODE-LICENSE.txt', 'notices.txt',
    'apps/vision/person.onnx', 'apps/vision/SOURCES.txt', 'apps/vision/LICENSE-ORT.txt',
    'apps/vision/LICENSE-YOLOX.txt', 'apps/vision/NOTICES-ORT.txt',
    'node_modules/onnxruntime-node/package.json', 'node_modules/onnxruntime-common/package.json',
}
PREFIXES = ('decoder/', 'apps/web/dist/home/', 'node_modules/onnxruntime-node/dist/',
            'node_modules/onnxruntime-node/bin/napi-v3/win32/x64/',
            'node_modules/onnxruntime-common/dist/cjs/')
PROOF = (
    'preview-endurance.json', 'preview-endurance.md', 'preview-stress.csv', 'preview-stress.md',
    'preview-interruptions.csv', 'preview-interruptions.md', 'low-light-counts.csv',
    'low-light-events.csv', 'low-light.md', 'exam-rehearsal.json', 'exam-rehearsal-interactive.json',
    'concurrent-rc.md', 'concurrent-rc.json', 'examiner.md',
)


def digest(path):
    with path.open('rb') as f:
        out = sha256()
        while chunk := f.read(1024 * 1024):
            out.update(chunk)
        return out.hexdigest()


def check(condition, message):
    if not condition:
        raise ValueError(message)


def assets():
    check(digest(HUB) == Path(str(HUB)+'.sha256').read_text().strip(), 'Hub digest changed')
    yield 'Relay Home.exe', HUB.read_bytes()
    yield 'START HERE.txt', (DOCS / 'INSTALL.md').read_text(encoding='utf8').replace('\n', '\r\n').encode('utf-8-sig')
    for script in ('Open-Exam-Lab.cmd', 'Review-Hall.cmd', 'scripts/pick-hall.ps1'):
        yield script, Path(script).read_text(encoding='utf8').replace('\n', '\r\n').encode()
    for name in ('lab.cjs', 'hall.cjs'):
        yield 'Offline/'+name, (CACHE/name).read_bytes()
    with ZipFile(CACHE/'payload.zip') as z:
        check(SUPPORT.issubset(z.namelist()), 'Missing runtime')
        for name in z.namelist():
            if name in SUPPORT or name.startswith(PREFIXES):
                yield 'Offline/'+name, z.read(name)
    # Carry the exact optional native build from the previous sealed release.
    check(digest(PREVIOUS) == Path(str(PREVIOUS)+'.sha256').read_text().strip().split()[0].lower(),
          'Review prior Android release before packaging')
    with ZipFile(PREVIOUS) as z:
        yield ANDROID, z.read(ANDROID)
    for name in ('Engineering-report.pdf', 'Engineering-report.docx', 'Research-paper.pdf',
                 'Research-paper.docx', 'Relay-Home-viva.pptx', 'README.md', 'VIVA.md',
                 'INSTALL.md', 'residential-evaluation.md'):
        path = DOCS/name
        yield path.as_posix(), path.read_bytes()
    for file in ('deliverables/report/examiner-10-min.md', 'THIRD_PARTY_NOTICES.md'):
        yield file, Path(file).read_bytes()
    for name in PROOF:
        path = Path('evidence/entry')/name
        yield path.as_posix(), path.read_bytes()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('edition', help='RC1, RC2, ... Each candidate must be new.')
    parser.add_argument('--verify', action='store_true', help='Compare a sealed ZIP with the reviewed inputs')
    args = parser.parse_args()
    label = args.edition
    check(re.fullmatch(r'RC[1-9][0-9]*', label), 'Expected RC number')
    archive = Path('deliverables')/('RelayHome-Academic-'+label+'.zip')
    side = Path(str(archive)+'.sha256')
    if args.verify:
        check(archive.is_file(), 'Missing candidate')
    else:
        check(not side.exists() and not archive.exists(), 'Use a new edition')
    hashes = {}
    with (nullcontext() if args.verify else ZipFile(archive, 'x', ZIP_DEFLATED, compresslevel=4)) as z:
        for name, data in assets():
            path = PurePosixPath(name)
            check(name == str(path) and not path.is_absolute() and '..' not in path.parts and
                  not re.search(r'[\\:\r\n]|(?:^|/)\.|[.](?:mp4|mov|webm|relay.json|pem|cer|key|pfx|env|log)$',
                                name, re.I), 'Unexpected path '+name)
            check(data and name.casefold() not in {s.casefold() for s in hashes}, 'Empty or duplicate '+name)
            hashes[name] = sha256(data).hexdigest()
            packed = path.suffix in ('.docx', '.pptx', '.apk', '.pdf') or name == 'Relay Home.exe'
            if z is not None:
                z.writestr(name, data, compress_type=ZIP_STORED if packed else ZIP_DEFLATED)
        manifest = ''.join(f'{v}  {k}\n' for k, v in hashes.items())
        if z is not None:
            z.writestr('SHA256SUMS.txt', manifest)
    # These are the only two external Node packages in the offline edition.
    out = Path(mkdtemp(prefix='Relay Home Academic '+label+' '))
    for module in ('onnxruntime-node', 'onnxruntime-common'):
        check(not any((p/'node_modules'/module).exists() for p in out.parents), 'External '+module)
    with ZipFile(archive) as z:
        check(len(z.namelist()) == len(hashes)+1 and set(z.namelist()) == set(hashes) | {'SHA256SUMS.txt'}, 'Unexpected entry')
        z.extractall(out)  # ZipFile checks every member CRC during extraction.
    check((out/'SHA256SUMS.txt').read_bytes() == manifest.encode(), 'Manifest mismatch')
    for name, expected in hashes.items():
        check(digest(out/name) == expected, 'Mismatch '+name)
    checksum = digest(archive)
    expected_side = f'{checksum}  {archive.name}\n'
    if side.exists():
        check(side.read_text(encoding='ascii') == expected_side, 'Archive checksum mismatch')
    else:
        with side.open('x', encoding='ascii') as f:
            f.write(expected_side)
    print(archive, archive.stat().st_size, 'bytes, verified files', len(hashes), 'SHA-256', checksum)
    print('Run test:exam and test:hall with RELAY_EXAM_RELEASE set to', out.resolve())


if __name__ == '__main__':
    main()
