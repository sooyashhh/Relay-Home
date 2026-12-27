"""Allowlist only the Windows demo runtime, model files, web build and notices."""
from pathlib import Path
from sys import argv
from decoder import prepare
from zipfile import ZipFile, ZIP_DEFLATED

archive, node, license_path, mongo = map(Path, argv[1:])
root = archive.parent

with ZipFile(archive, 'w', ZIP_DEFLATED, compresslevel=5) as package:
    for path in prepare(root):
        package.write(path, 'decoder/' + path.name)
    package.write(node, 'node.exe')
    package.write(license_path, 'NODE-LICENSE.txt')
    package.write(mongo / 'bin/mongod.exe', 'mongodb/mongod.exe')
    for name in ('LICENSE-Community.txt', 'MPL-2', 'README', 'THIRD-PARTY-NOTICES'):
        package.write(mongo / name, 'mongodb/' + name)
    for name in ('demo.cjs', 'vision.cjs', 'notices.txt'):
        package.write(root / name, name)
    for name in ('personalized', 'withoutRoutine', 'results', 'cases'):
        package.write('ml/artifacts/' + name + '.json')
    for name in ('person.onnx', 'face.onnx', 'family.onnx', 'SOURCES.txt',
                 'anti-spoof-mn3.onnx', 'LICENSE-anti-spoof-mn3.txt',
                 'LICENSE-ORT.txt', 'LICENSE-YOLOX.txt', 'LICENSE-YuNet.txt', 'LICENSE-SFace.txt', 'NOTICES-ORT.txt'):
        package.write(Path('apps/vision') / name)
    for name in ('onnxruntime-node', 'onnxruntime-common'):
        package.write(Path('node_modules') / name / 'package.json')
    for base in (Path('apps/web/dist'), Path('node_modules/playwright-core'),
                 Path('node_modules/onnxruntime-node/dist'), Path('node_modules/onnxruntime-common/dist/cjs'),
                 Path('node_modules/onnxruntime-node/bin/napi-v3/win32/x64')):
        for path in sorted(base.rglob('*')):
            if path.is_file() and not path.is_symlink():
                package.write(path)
    assert 'apps/web/dist/index.html' in package.namelist()
    assert 'node_modules/playwright-core/index.js' in package.namelist()
    for name in ('onnxruntime_binding.node', 'onnxruntime.dll', 'DirectML.dll'):
        assert 'node_modules/onnxruntime-node/bin/napi-v3/win32/x64/' + name in package.namelist()
    print('Runtime files', len(package.namelist()))
