"""Build-time fetch only. Ship a pinned Windows shared decoder and its license."""
from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
from zipfile import ZipFile
from shutil import copyfileobj

URL = 'https://github.com/FFmpeg-Builds/FFmpeg-Builds/releases/download/autobuild-2026-12-26-12-40/ffmpeg-n8.1.4-49-gaa9f7a5289-win64-lgpl-shared-8.1.zip'
SHA256 = 'fb5cfaaae79a99030c4f906d8b58b6107213960c9cedafc9a9ab60fc9aeeacab'
FILES = ('ffmpeg.exe', 'avcodec-62.dll', 'avdevice-62.dll', 'avfilter-11.dll',
         'avformat-62.dll', 'avutil-60.dll', 'swresample-6.dll', 'swscale-9.dll')


def prepare(folder):
    source = folder / 'ffmpeg-lan.zip'
    if not source.exists():
        tmp = source.with_suffix('.part')
        with urlopen(URL, timeout=120) as response, tmp.open('wb') as out:
            copyfileobj(response, out)
        if sha256(tmp.read_bytes()).hexdigest() != SHA256:
            raise ValueError('Unexpected FFmpeg download')
        tmp.replace(source)
    if sha256(source.read_bytes()).hexdigest() != SHA256:
        raise ValueError('Unexpected cached FFmpeg archive')
    target = folder / 'decoder'
    target.mkdir(exist_ok=True)
    with ZipFile(source) as z:
        for name in (*FILES, 'LICENSE.txt'):
            suffix = '/' + ('' if name == 'LICENSE.txt' else 'bin/') + name
            entry, = [n for n in z.namelist() if n.endswith(suffix)]
            with z.open(entry) as src, (target / name).open('wb') as out:
                copyfileobj(src, out)
            yield target / name


if __name__ == '__main__':
    print('Prepared', len(list(prepare(Path('.relay-cache/one-click')))), 'files')
