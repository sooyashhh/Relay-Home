# Relay Home | Smart Home Security and Emergency Alert System

## Active continuation • 27 Dec 2026 IST • from 71e3563

4ab069f followed by the gate correction and explicit interruption checkpoint. 15/15 targeted tests passed, previous 144 synthetic rows and development scores unchanged. Next run python scripts/caviar.py evaluation then .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts evaluation and scripts/run-caviar.ts evaluation. No tuning on version 2. Verify the full build, isolated regressions and package separately. Hardware remains deferred.

## Current checkpoint • Phone Camera edition • 27 Dec 2026 IST

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. Resumed 1241af6. Last implementation/test checkpoint 830bc0d. This closing checkpoint records the verified release. No outstanding migration, pairing or new network configuration. Leave unrelated Opensky-0.9.18-win-x64-Setup.exe and deliverables/android/ untracked. No publication.

Start with git status --short --branch, git log -8 --oneline, git diff and git diff --cached. Read AGENTS.md, Relay-Home-Codex.md and all eight memory files. MASTER.md and evidence/entry/handoff-v1.14.md preserve earlier requirements. One developer, same branch, same mobile-first homeowner PWA, Windows AI hub, optional native Android, single watch and separate lab. Physical tests deferred by owner. Do not pair, access hardware, discover LAN devices, send real alerts, enroll anyone or publish without authorization.

## Start and recover

- [Final ZIP](deliverables/RelayHome-Phone.zip) • 26 entries, 375903628 bytes, SHA-256 982c0db926f66bd9eace97ab58a01d5ed2bcbbda9ad282ac7cf1569fe3578fc6. Extract all. On Windows x64 with Chrome or Edge double-click Relay Home Phone.exe. Dev copy at .relay-cache\one-click\Relay Home Phone.exe. Start-Demo.cmd remains the old public 1.14.
- See START HERE.txt or [Phone Camera guide](deliverables/phone/START-HERE.md). Home app & browser access → Enable home Wi-Fi. Trust only this hub's public .cer after verifying it. Never bypass warnings. Scan, compare and approve within 90 s in Safari on iPhone or Chrome on Android. If installed storage is separate, Scan laptop QR inside the PWA. Native Android notification pairing remains separate. No APK, Tailscale or external FFmpeg required for phone video.
- Home → Rear camera or Front camera → Use this phone as a camera. Allow video, check laptop preview, select watch, set line or area and arm with private PIN. For a supervised quiet trial use Quiet hub with recipients disconnected. Approved viewers can see frames. Keep laptop awake and phone unlocked, stationary and foregrounded. Stop sharing interrupts an armed watch. Resume from original browser or PIN disarm at laptop and set up again. Reboot starts disarmed.
- Rollback • Disarm, disconnect test grants, turn off Wi-Fi access, remove retired certificates, exit from tray, keep user data. Prior [WiFi release](deliverables/RelayHome-WiFi.zip) remains unchanged, SHA-256 619521b6eb3f969faba165337656a005687e5b0c6c203a4c79319f3d38343ffc. It supports viewing and CCTV only for this workflow. Earlier archives and frozen evidence remain intact.

## Dated history and proof • 27 Dec 2026

- Previous WiFi edition through 1241af6 added the bundled decoder, private opt-in HTTPS and QR, encrypted restore, access removal and recovery. 4fb1715 added device-bound sequenced uploads and Windows vision. 41af065 added the foreground phone camera, settings and live views. 51a601b added setup preview, packaged checks and watch regressions. 830bc0d tested permission denial and revocation.
- From root with local dev prerequisites, npm.cmd run build, npm.cmd run typecheck, npm.cmd run lint and npm.cmd test passed (73/73). Existing Vite size warning remains. Quick check npm.cmd run test:phone uses loopback HTTPS, Mongo and actual CPU inference on controlled inputs. npm.cmd run test:phone-ui uses generated video and two mobile Chromium profiles. Permission denial, access removal, second viewer, interruption, resume, PIN and one tracked inward crossing passed across these checks. See .relay-cache/phone-*.png.
- npm.cmd run test:home, test:qr -- --wifi, test:launch, test:rtsp -- --browser --bundled, test:gate, test:watch, test:tray and test:browser passed. npm.cmd run build:windows -- --phone and npm.cmd run test:windows -- --phone passed Chrome, restored Edge and tray checks. All 495 extracted files matched, optional debug APK unchanged. python scripts/session3-archive.py Phone verified CRC, allowlist and per-member SHA-256. Get-FileHash deliverables/RelayHome-Phone.zip matched its .sha256. Use a new Phone- suffix for future archives. Logs .relay-cache/pcam-*, pfinal-* and TEST_RESULTS.md.

## First unfinished acceptance

1. When the owner is ready, follow deliverables/phone/START-HERE.md separately on real Safari and Android Chrome. Time first trust separately from QR approval. Verify both lenses, upright preview, actual pass-by versus crossing, valuable movement, door/window change, cover, Wi-Fi loss, lock and resume, PIN disarm and revoke. Inspect apps/web/home/PhoneCamera.tsx and scripts/windows/phone-camera.ts for capture issues. Record platform, timing, fault and recovery in TEST_RESULTS.md without images or secrets. Check native locked-screen alert delivery separately. Real devices and Safari have not been verified.
2. On an authorized network test Find my cameras with actual DVR/NVR model, firmware, codec, clock, ONVIF Media1, preview, DPAPI recall and PIN. Test charger transitions and overnight monitoring with supervision. No 24/7 or field reliability claim.
3. Evaluate new labelled tuning and held-out footage with packages/core/src/gate.ts and scripts/tracking-study.ts. Keep evidence/entry/tracking-baseline.csv and synthetic-policy-trials.csv frozen. Similar-size substitutions and inside-only arrivals remain open. Review [known issues](KNOWN_ISSUES.md) and [examiner guide](evidence/entry/examiner.md).
