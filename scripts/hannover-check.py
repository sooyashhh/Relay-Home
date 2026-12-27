"""Noncommercial research only. See evidence/entry/detector-study.md for attribution."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import urllib.request
import zipfile
import zlib
from PIL import Image

root = Path('.relay-cache/icsens')
root.mkdir(parents=True, exist_ok=True)
site = 'https://data.uni-hannover.de/'
archive = site+'vault/icsens/nguyen/multi-view-pedestrian-tracking/view1.zip'
truth = site+'dataset/733e368e-a481-4f85-8aac-2abcc35a0673/resource/bef2b16c-e8cc-4461-a63f-0be46239d5e0/download/ground_truth.zip'
total = 11072806117


def fetch(url, length, offset=None):
    headers = {}
    if offset is not None:
        stop = offset+length-1
        headers['Range'] = f'bytes={offset}-{stop}'
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=60) as r:
        if offset is not None and (r.status != 206 or r.headers['Content-Range'] != f'bytes {offset}-{stop}/{total}'):
            raise ValueError('Bounded ZIP access unavailable')
        return r.read(length+1)


def pinned(file, digest, load):
    path = root/file
    data = path.read_bytes() if path.exists() else load()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Changed metadata '+file)
    if not path.exists():
        path.write_bytes(data)
    return zipfile.ZipFile(io.BytesIO(data))


def extract_frame(member, directory):
    offset = member.header_offset + total - 524288
    # Only the requested PNG, with its small ZIP member header. No path extraction.
    if not 0 < member.file_size <= 6000000 or member.compress_size > 6000000:
        raise ValueError('Unexpected frame size')
    size = member.compress_size + 512
    blob = fetch(archive,size,offset)
    if len(blob)!=size or blob[:4]!=b'PK\x03\x04':
        raise ValueError('Invalid ZIP member')
    header = 30 + int.from_bytes(blob[26:28],'little') + int.from_bytes(blob[28:30],'little')
    if header>512 or not blob[30:header].startswith(member.filename.encode()):
        raise ValueError('Wrong member')
    payload = blob[header:header+member.compress_size]
    if member.compress_type == zipfile.ZIP_DEFLATED:
        return zlib.decompressobj(-15).decompress(payload,member.file_size+1)
    if member.compress_type == zipfile.ZIP_STORED:
        return payload
    raise ValueError('Unsupported compression')


def prepare():
    directory = pinned('directory2.dat','8d44949ec498641818ccb89862e7f5129168cb66ddfbf18d050c8e7f2707133f',
                       lambda: fetch(archive,524288,total-524288))
    labels = pinned('ground_truth.zip','10e36036ceb02de4bf9dfcdaa285e136251777982197d6c376bc9b7dd9af9e00',
                    lambda: fetch(truth,2000000))
    rows = []
    for seq in range(10):
        manual = labels.read(f'ground_truth/view1/{seq:04d}.txt').decode().splitlines()
        frames = sorted([m for m in directory.infolist() if m.filename.startswith(f'view1/{seq:04d}/left/')
                         and m.filename.endswith('.png')],key=lambda m:m.filename)
        assert len(frames)>100
        for k in range(1,5):
            index = len(frames)*k//5
            member = frames[index]
            assert member.filename.endswith(f'/{index:06d}.png')
            path = root/f'{seq}-{index}.png'
            data = path.read_bytes() if path.exists() else extract_frame(member,directory)
            if len(data)!=member.file_size or zlib.crc32(data)!=member.CRC:
                raise ValueError('ZIP verification failed')
            if not path.exists():
                path.write_bytes(data)
            with Image.open(io.BytesIO(data)) as image:
                w,h = image.size
            assert 0<h<=w
            refs = []
            for row in manual:
                frame, _, x, y, bw, bh, _, occ, _ = map(float,row.split())
                if frame==index:
                    refs.append([x+bw/2,y+bh/2,bw,bh,occ])
            rgba = subprocess.check_output(['ffmpeg','-v','error','-nostdin','-i',str(path),'-vf',
                f'scale=416:{round(416*h/w)},pad=416:416:0:0:color=0x727272','-pix_fmt','rgba','-f','rawvideo','pipe:1'])
            assert len(rgba)==416*416*4
            path.with_suffix('.rgba').write_bytes(rgba)
            rows.append(dict(seq=seq,index=index,width=w,height=h,sha256=hashlib.sha256(data).hexdigest(),refs=refs))
        print('Verified and resized sequence',seq,flush=True)
    (root/'frames.json').write_text(json.dumps(rows))


if __name__=='__main__':
    prepare()
