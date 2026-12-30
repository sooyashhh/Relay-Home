"""Build a local academic candidate from reviewed assets, then verify an extracted copy."""
from hashlib import sha256
from pathlib import Path, PurePosixPath
import argparse
from tempfile import mkdtemp
from contextlib import nullcontext
import re
import posixpath
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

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


def handout(path, portable):
    data = path.read_bytes()
    if not portable or path.name not in {'examiner.md', 'night-tracks.md', 'THIRD_PARTY_NOTICES.md'}:
        return data
    # Keep the presentation and data local. Older development references belong
    # to the corresponding source revision, not an incomplete copy in the ZIP.
    def reference(match):
        target = match.group(1)
        if '://' in target or target in ('../../THIRD_PARTY_NOTICES.md', 'night-tracks-counts.csv',
                                          'night-tracks-events.csv'):
            return match.group()
        if target == 'apps/vision/SOURCES.txt':
            return '](Offline/apps/vision/SOURCES.txt)'
        source = posixpath.normpath(posixpath.join(path.parent.as_posix(), target))
        check(Path(source).is_file(), 'Missing source '+source)
        return '](https://github.com/sooyashhh/Relay-Home/blob/041b101eb3aeeedd5df23a35ed68645d0822e2d8/'+source+')'
    return re.sub(r'\]\(([^)]+)\)', reference, data.decode('utf8')).encode('utf8')


def assets(label):
    portable = label not in ('RC1', 'RC2')
    audit = label != 'RC1'
    cache = Path('.relay-cache/academic-audit' if audit else '.relay-cache/academic-rc')
    hub = cache / 'Relay Home Academic RC.exe'
    if portable:
        for name in ('academic-rc.md', 'night-tracks.md', 'night-tracks-counts.csv', 'night-tracks-events.csv'):
            path = Path('evidence/entry')/name
            yield path.as_posix(), handout(path, True)
    if audit:
        for file in ('FINAL_AUDIT.md', 'deliverables/academic-29/TEAM.md'):
            yield file, Path(file).read_bytes()
    check(digest(hub) == Path(str(hub)+'.sha256').read_text().strip(), 'Hub digest changed')
    yield 'Relay Home.exe', hub.read_bytes()
    start = (DOCS/'INSTALL.md').read_text(encoding='utf8')
    if audit:
        start = start.replace('START THE EXAM IN ONE CLICK',
            'Start with deliverables\\academic-29\\TEAM.md for roles and the ten-minute script.\n'
            'Read FINAL_AUDIT.md before quoting results. Use the offline lab for class.\n\n'
            'START THE EXAM IN ONE CLICK')
    yield 'START HERE.txt', start.replace('\n', '\r\n').encode('utf-8-sig')
    for script in ('Open-Exam-Lab.cmd', 'Review-Hall.cmd', 'scripts/pick-hall.ps1'):
        yield script, Path(script).read_text(encoding='utf8').replace('\n', '\r\n').encode()
    for name in ('lab.cjs', 'hall.cjs'):
        yield 'Offline/'+name, (cache/name).read_bytes()
    with ZipFile(cache/'payload.zip') as z:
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
        yield file, handout(Path(file), portable)
    for name in PROOF:
        path = Path('evidence/entry')/name
        yield path.as_posix(), handout(path, portable)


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
        for name, data in assets(label):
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
    if label not in ('RC1', 'RC2'):
        for name in hashes:
            if name.endswith('.md') and not name.startswith('Offline/'):
                body = (out/name).read_text(encoding='utf8')
                for ref in re.findall(r'\]\(([^)]+)\)', body):
                    if '://' not in ref:
                        target = posixpath.normpath(posixpath.join(posixpath.dirname(name), ref.split('#')[0]))
                        check(target in hashes, 'Missing ZIP reference '+target)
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
