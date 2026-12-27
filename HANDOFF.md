# Relay Home | Smart Home Security and Emergency Alert System

## Session 3 work • 27 Dec 2026 • branch feature/relay-final

Home PWA now offers front/rear capture and approved live viewing, movable watch areas, entrance line, door and window monitoring, valuables, motion, profiles, optional family/replay and encrypted incident photos. Windows recognizes the new armed input. npm.cmd run test:phone-ui passed two mobile Chrome profiles over real HTTPS with generated camera data, separate laptop viewer, stop/resume, detection settings and PIN disarm. Reviewed mobile and desktop images. npm.cmd run test:phone passed a translated public-domain still through HTTPS and real ONNX inference to exactly one tracked entry. Corrected useRef and unused test variable, typecheck and lint passed. Minor warning copy updated after this run. Next • Wire automatic phone preview in the laptop setup window before arming. Check stale-frame and disconnect behavior, browser smoke, full suite, one-click --phone package and archive.

## Current checkpoint • WiFi edition • 27 Dec 2026 IST

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. This phase resumed 8d0ae9d. The latest code checkpoint is a34a98e. The closing checkpoint records the verified WiFi ZIP. No outstanding migration, launch process or network configuration. Keep Opensky-0.9.18-win-x64-Setup.exe and deliverables/android/ untracked and untouched. No external publication.

Start with git status --short --branch, git log -8 --oneline, git diff and git diff --cached. Read AGENTS.md, Relay-Home-Codex.md and all eight memory files. MASTER.md and evidence/entry/handoff-v1.14.md preserve historical decisions. Work alone on the same branch. Preserve the shared mobile-first PWA, headless Windows AI, optional native Android, one active watch and separate lab. No hardware access, LAN discovery, real alerts, identity enrollment, pairing or publication without owner authorization. Physical pairing is expressly deferred.

## Run

- [Current ZIP](deliverables/RelayHome-WiFi.zip) • 26 entries, 375888005 bytes, SHA-256 619521b6eb3f969faba165337656a005687e5b0c6c203a4c79319f3d38343ffc. Extract all and double-click Relay Home WiFi.exe on Windows x64 with Chrome or Edge. No Tailscale account, external FFmpeg, APK or terminal needed for home Wi-Fi browser access. Follow START HERE.txt or the [current guide](deliverables/wifi/START-HERE.md). The Windows development copy is .relay-cache\one-click\Relay Home WiFi.exe. Start-Demo.cmd is still the old public 1.14.
- Local access is opt-in. Use Home app & browser access → Enable home Wi-Fi. Only the public .cer is copied from the trusted hub for first-time device trust. Never skip a TLS warning. Scan, compare and approve in 90 s. Expiry, address changes or resetting Wi-Fi require setup again. Remove retired certificates. The installed PWA has Scan laptop QR for isolated storage. Native notifications require separate pairing.
- To roll back, disarm any test watch, disconnect browser access, remove obsolete certificates and exit from the tray. Preserve user data. The unchanged [Session 3 archive](deliverables/RelayHome-Session-3.zip) still requires an external decoder and trusted HTTPS configuration. Earlier releases, academic drafts, public 1.14 and frozen experiments remain intact.

## Verified work

- 9a1ab62 embedded a checksum-pinned shared FFmpeg runtime. 1c69a5a added private QR-only HTTPS, DPAPI-protected restore and access management. bc84cfd added in-app scanning, optional overlay switching and 30-second restore retry. a34a98e corrected hover contrast, exercised busy port recovery and updated packaging and setup.
- Quick check from root with local MongoDB and OpenSSL available • .\node_modules\.bin\tsx.cmd --test tests/group-tracking.test.ts tests/gate.test.ts tests/recorder.test.ts tests/homeowner.test.ts passed 13/13. npm.cmd test passed 67/67. npm.cmd run build, typecheck, lint, test:home, test:qr, test:qr -- --wifi, test:rtsp -- --browser --bundled, test:launch, test:browser, test:gate, test:watch, test:tray and .\scripts\build-android.ps1 passed. Vite size warnings remain. See TEST_RESULTS.md for scope and logs.
- npm.cmd run build:windows -- --lan and npm.cmd run test:windows -- --lan passed. Checked all 495 extracted files. python scripts/session3-archive.py WiFi verified the allowlist, CRC and every file hash. Use a fresh WiFi- suffix for future archives. Logs in .relay-cache/ship-*, wfinal-*, release-wifi-*, wifi-android.log. Corrected images in .relay-cache/wifi-390.png and wifi-1366.png. Never distribute fixture secrets or private data.

## First unfinished acceptance

1. Await owner authorization for physical tests. Start from deliverables/wifi/START-HERE.md. Time first trust separately from QR approval on real iPhone and Android. Test Home Screen fresh scan, restart with delayed network, removal, and native Android receipt while locked. Record outcomes in TEST_RESULTS.md without secrets. No physical timing claim.
2. On an authorized network check Find my cameras with the actual DVR/NVR, model, firmware, codec, clock, ONVIF Media1, preview, DPAPI recall and PIN controls. Verify pass-by versus crossing, separate feed loss, return and charger transitions, then a supervised awake overnight trial. Startup remains disarmed. No 24/7 readiness claim.
3. For tracking changes, use new labelled tuning and held-out footage with packages/core/src/gate.ts and scripts/tracking-study.ts. Keep evidence/entry/tracking-baseline.csv and synthetic-policy-trials.csv frozen. Similar-size substitutions and inside-only arrivals remain open. Review [known issues](KNOWN_ISSUES.md) and [examiner guide](evidence/entry/examiner.md). Never treat fixtures as real-world accuracy.
