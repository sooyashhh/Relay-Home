# Camera integration notices

- Existing model sources, SHA-256 and license files are in [apps/vision](apps/vision/SOURCES.txt). This path reuses YOLOX Nano 0.1.1rc0 (Apache-2.0) and [Microsoft ONNX Runtime](https://github.com/microsoft/onnxruntime) 1.20.1 (MIT) on CPU. The [packaging allowlist](scripts/windows/package.py) and [build script](scripts/windows/build.mjs) collect bundled licenses for models, libraries and Windows components.
- [FFmpeg](https://ffmpeg.org/legal.html) external executable from the [Gyan Windows build](https://www.gyan.dev/ffmpeg/builds/), 9.1-full_build, GPL v3 or later as reported by this installed binary, SHA-256 3ab4a9c404504ebff6662d6a48661db952f88ee7fb7d5949a711cad7a763b2cf. Installed separately on PATH. RTSP over TCP and image2pipe for decoding. libx264 for the test publisher only. This developer build is never bundled. The separate WiFi runtime is documented below.
- [MediaMTX 1.23.0](https://github.com/bluenviron/mediamtx/releases/tag/v1.23.0), test-only Windows amd64 ZIP, MIT, copyright 2019 aler9. Retain LICENSE beside the extracted executable. [Fixture setup](scripts/rtsp-fixture.ps1) verifies the archive and still by SHA-256. No test executable or photo shipped.
- [NASA astronaut photograph](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut) from scikit-image v0.24.0 data, public domain. Used solely for a static camera transport and person detection check. No identity enrolment or recognition.
- Gate association is project TypeScript. No imported tracking, NVR, bridge or ONVIF package. The existing package-lock.json remains authoritative for the JS dependency tree.

## Session 3 onboarding

- [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator), MIT, Copyright (c) 2009 Kazuhiko Arase. Creates invitations entirely inside the local browser. The QR Code trademark belongs to DENSO WAVE INCORPORATED.
- [saxes 6.0.0](https://github.com/lddubeau/saxes), ISC, and [xmlchars 2.2.0](https://github.com/lddubeau/xmlchars), MIT. Parse ONVIF XML replies. License files are included by the Windows packager.
- [jsQR 1.4.0](https://github.com/cozmo/jsQR), Apache 2.0, used for the QR test canvas and the WiFi edition’s optional on-device PWA scanner. The scanner requests camera permission on demand.
- [Tailscale CLI](https://tailscale.com/docs/reference/tailscale-cli) is optional and user installed. No Tailscale binaries are distributed. All npm integrity values are locked in package-lock.json.

MIT permission notice for qrcode-generator

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

[saxes 6.0.0 license](https://github.com/lddubeau/saxes/blob/v6.0.0/LICENSE)

The ISC License

Copyright (c) Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR
IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

====

The following license is the one that governed sax, from which saxes
was forked. Isaac Schlueter is not *directly* involved with saxes so
don't go bugging him for saxes issues.

The ISC License

Copyright (c) Isaac Z. Schlueter and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR
IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

====

`String.fromCodePoint` by Mathias Bynens is no longer used, but it can
still be found in old commits. It was once used according to terms of
MIT License, as follows:

    Copyright Mathias Bynens <https://mathiasbynens.be/>

    Permission is hereby granted, free of charge, to any person obtaining
    a copy of this software and associated documentation files (the
    "Software"), to deal in the Software without restriction, including
    without limitation the rights to use, copy, modify, merge, publish,
    distribute, sublicense, and/or sell copies of the Software, and to
    permit persons to whom the Software is furnished to do so, subject to
    the following conditions:

    The above copyright notice and this permission notice shall be
    included in all copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
    EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
    MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
    NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
    LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
    OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
    WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Windows WiFi edition • FFmpeg shared decoder

This software uses libraries from the FFmpeg project under LGPL v3 or later.
Copyright 2000–2026 the FFmpeg developers. The unmodified ffmpeg.exe and seven
shared DLLs run as a separate process. See decoder/LICENSE.txt in the extracted
runtime for the license. The shared files may be replaced with compatible builds.
No FFplay or FFprobe binaries are bundled.

- [Exact Windows x64 LGPL shared archive](https://github.com/FFmpeg-Builds/FFmpeg-Builds/releases/download/autobuild-2026-12-26-12-40/ffmpeg-n8.1.4-49-gaa9f7a5289-win64-lgpl-shared-8.1.zip)
- SHA-256 fb5cfaaae79a99030c4f906d8b58b6107213960c9cedafc9a9ab60fc9aeeacab
- [FFmpeg upstream source at aa9f7a5289](https://github.com/FFmpeg/FFmpeg/tree/aa9f7a5289)
- [Build scripts and releases](https://github.com/FFmpeg-Builds/FFmpeg-Builds/releases/tag/autobuild-2026-12-26-12-40)
- For configuration run the bundled ffmpeg.exe with -buildconf. Before redistributing outside the local project, review all linked components and provide corresponding source and build materials as required. See [FFmpeg licensing](https://ffmpeg.org/legal.html).


## Development-only CAVIAR video evaluation

The [EC funded CAVIAR project, IST 2001 37540](https://homepages.inf.ed.ac.uk/rbf/CAVIAR/) supplies [Lisbon frontal recordings and manual CVML annotations](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/) under Creative Commons BY-SA as stated by the publisher. Source files and SHA-256 pins are in evidence/entry/caviar-inputs.sha256. The optional research scripts sample frames and derive normalized coordinates and virtual crossing counts locally. Retain attribution and share alike for adaptations. The raw data and detector outputs are excluded from the application and Git.

Additional CAVIAR inputs are pinned in evidence/entry/crowd-inputs.sha256, with the same developer-only uses, EC CAVIAR project attribution and CC BY-SA conditions as above. The new split includes both Lisbon front and corridor views.

The EC CAVIAR project also supplies the Grenoble INRIA lobby recordings and XML in evidence/entry/lobby-inputs.sha256. Same CC BY-SA terms and developer-only use. [Dataset](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/).

Developer CCTV suite • [Venice at night by Amada44](https://commons.wikimedia.org/wiki/File:Venice_at_night.webm), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). First 24 MiB of the silent original, SHA-256 2db21c559e956e617d4482c4c8c14f4fa4112369fdbbecad32855af729f36ba4. Development-only excerpt trimmed to 375 frames, resized and re-encoded. Retain attribution and share alike. CAVIAR development excerpt is trimmed and re-encoded, including a dimmed version. No media distributed.

Optional remote video-only connectivity checks use the [Wowza developer stream](https://www.wowza.com/developer/rtsp-stream-test) and [Leone25 developer test pattern](https://github.com/Leone25/rtsp-test-stream). Short testing only. Neither stream is saved or shipped.

Offline detector comparison only • [MEGVII YOLOX Tiny, 0.1.1rc0](https://github.com/Megvii-BaseDetection/YOLOX/releases/tag/0.1.1rc0) [Apache 2.0](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/LICENSE), SHA-256 427cc366d34e27ff7a03e2899b5e3671425c262ea2291f88bb942bc1cc70b0f7. This experimental file is excluded from the application and Git. The additional six Grenoble recordings in evidence/entry/detector-inputs.sha256 and derived timing results use the same EC CAVIAR attribution and CC BY-SA terms above.

Noncommercial evaluation only • Uyen Nguyen (2020), [i.c.sens Multi-view pedestrian tracking dataset](https://doi.org/10.25835/0082741), LUIS, [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/). [Publisher and documentation](https://data.uni-hannover.de/dataset/multi-view-pedestrian-tracking). Sampled and resized 40 View 1 left images and derived aggregate detection counts from manual labels. No images, raw labels or training data are shipped. Respect noncommercial terms when reproducing this study.

Review experiment only • [MEGVII YOLOX-S and YOLOX-M ONNX 0.1.1rc0](https://github.com/Megvii-BaseDetection/YOLOX/releases/tag/0.1.1rc0), [Apache 2.0](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/LICENSE). Official SHA-256 pins computed in scripts/review-inputs.py. The same EC CAVIAR IST 2001 37540 CC BY-SA conditions apply to the eight additional clips and annotations in evidence/entry/review-inputs.sha256. Derivatives are sampled virtual crossing counts. No clips or extra weights distributed.

### MOTChallenge MOT17 research data

[MOTChallenge team and contributors](https://motchallenge.net/data/MOT17/), MOT17-04-DPM and MOT17-09-DPM, official raw sequence previews and training annotations. Noncommercial research under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Derived study tables carry the same terms. See [protocol and transformations](evidence/entry/night-study.md). Neither training data nor video is bundled with Relay Home.

### MOT20 research data

[MOTChallenge team and contributors](https://motchallenge.net/data/MOT20/), training views MOT20-01 and MOT20-03. Noncommercial [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) research only. Derived measurements retain those terms. [Protocol](evidence/entry/motion-study.md). No footage or raw labels in product or Git.

Inter variable Latin, unmodified from @fontsource-variable/inter 6.0.1. Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter). SIL Open Font License 1.1. See apps/web/home/public/assets/Inter-OFL.txt, served with the local PWA at /home/assets/Inter-OFL.txt.
