# Camera integration notices

- Existing model sources, SHA-256 and license files are in [apps/vision](apps/vision/SOURCES.txt). This path reuses YOLOX Nano 0.1.1rc0 (Apache-2.0) and [Microsoft ONNX Runtime](https://github.com/microsoft/onnxruntime) 1.20.1 (MIT) on CPU. The [packaging allowlist](scripts/windows/package.py) and [build script](scripts/windows/build.mjs) collect bundled licenses for models, libraries and Windows components.
- [FFmpeg](https://ffmpeg.org/legal.html) external executable from the [Gyan Windows build](https://www.gyan.dev/ffmpeg/builds/), 9.1-full_build, GPL v3 or later as reported by this installed binary, SHA-256 3ab4a9c404504ebff6662d6a48661db952f88ee7fb7d5949a711cad7a763b2cf. Installed separately on PATH. RTSP over TCP and image2pipe for decoding. libx264 for the test publisher only. No FFmpeg or new codecs bundled.
- [MediaMTX 1.23.0](https://github.com/bluenviron/mediamtx/releases/tag/v1.23.0), test-only Windows amd64 ZIP, MIT, copyright 2019 aler9. Retain LICENSE beside the extracted executable. [Fixture setup](scripts/rtsp-fixture.ps1) verifies the archive and still by SHA-256. No test executable or photo shipped.
- [NASA astronaut photograph](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut) from scikit-image v0.24.0 data, public domain. Used solely for a static camera transport and person detection check. No identity enrolment or recognition.
- Gate association is project TypeScript. No imported tracking, NVR, bridge or ONVIF package. The existing package-lock.json remains authoritative for the JS dependency tree.

## Session 3 onboarding

- [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator), MIT, Copyright (c) 2009 Kazuhiko Arase. Creates invitations entirely inside the local browser. The QR Code trademark belongs to DENSO WAVE INCORPORATED.
- [saxes 6.0.0](https://github.com/lddubeau/saxes), ISC, and [xmlchars 2.2.0](https://github.com/lddubeau/xmlchars), MIT. Parse ONVIF XML replies. License files are included by the Windows packager.
- [jsQR 1.4.0](https://github.com/cozmo/jsQR), Apache 2.0, development only. Decodes the QR test canvas. No camera permissions.
- [Tailscale CLI](https://tailscale.com/docs/reference/tailscale-cli) is optional and user installed. No Tailscale binaries are distributed. All npm integrity values are locked in package-lock.json.

MIT permission notice for qrcode-generator

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
