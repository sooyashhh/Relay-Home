# Academic RC1 | Windows x64 acceptance

The owner’s local archive is **RelayHome-Academic-RC1.zip**, 510,456,124 bytes. Its SHA-256 is
`d6ca182e3f5ebb0abcadc1787e459517149e65538706b11c8aa1d4d165a1d835`.
The Windows executable inside has SHA-256
`b53701dbeae07879b597177f439ef29bb1a3c790739d99372b84a78d51683664`.
See [startup and troubleshooting](../../deliverables/academic-29/INSTALL.md). The package and local deck are separate from GitHub. The candidate is unsigned. There is no new public release.

## What was exercised on 29 December 2026

- **Windows hub.** The standalone executable ran in an isolated directory without development tools on PATH. Chrome and Edge passed first launch and repeat launch with port 4317 occupied. The checks covered embedded Node and MongoDB, bundled decoding, local HTTPS enable and disable, generated phone camera preview, homeowner PWA, trial entry, 3D room and parcel actions, replay of a persisted incident, restoration and clean shutdown. A separate automatic-start invocation reached the tray with camera and windows off. Total test elapsed time was 82.999 seconds. This includes scripted interaction and is not a launch benchmark.
- **Offline lab.** All 168 payload entries were checked against the allowlist and SHA-256 manifest after extraction. The extracted Open-Exam-Lab.cmd ran in verification mode with System32 as its PATH. Chrome exercised the shared lab at four viewport widths, including electrical limits, power calculations, virtual perimeter, saved results, interactive alert and 900-second replay intake. Local serving rejected API access and writes. Verification mode opens the browser through automation instead of invoking the Windows default URL handler.
- **Recorded review.** A test process ran the extracted Node, FFmpeg, Nano and ONNX runtime with a temporary local profile. Both ONNX modules resolved inside the extracted folder. Outputs for the same 75 samples of PP63 matched development byte for byte. Browser review checked incorrect pairs, gate setup, seeks, scoring and four replay events. No video or observations ship with the ZIP. The local file picker still requires Windows PowerShell and user selection.
- **Academic evidence.** The editable report, paper and deck were checked against the published measurements. See the [ten-minute run sheet](../../deliverables/report/examiner-10-min.md), [historical timed rehearsal](exam-rehearsal-interactive.json), [loaded replay](concurrent-rc.md) and [failed trials](preview-interruptions.md).

## Reproduce on the prepared laptop

1. Run npm.cmd run build and python scripts/academic-audit.py --viva. Preserve the prepared local deck, pinned runtime assets and prior sealed Android package.
2. Run npm.cmd run build:windows -- --phone --academic and npm.cmd run test:windows -- --phone --academic. The separate cache preserves the earlier Phone edition.
3. For another candidate use python scripts/academic-archive.py RC2 or the next unused number. To compare RC1 to the unchanged staged inputs use python scripts/academic-archive.py RC1 --verify. The script checks all names, contents and extracted hashes. Use only a trusted archive and build directory.
4. Set RELAY_EXAM_RELEASE to the temporary extraction folder printed by that command. Run npm.cmd run test:exam -- --duration recorded-1798410446286.relay.json and npm.cmd run test:hall on the prepared test fixtures. Clear the variable afterwards.

## Pending field checks

The RC uses the CPU model by default. The optional Android debug build is carried forward from the previous sealed edition. The software checks do not establish physical phone pairing, Android background delivery, projected-room usability, unattended overnight operation or physical Windows restart recovery. Score authorized home footage separately with the [private worksheet](../../deliverables/academic-29/residential-evaluation.md).
