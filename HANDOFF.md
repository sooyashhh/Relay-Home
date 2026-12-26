# Relay Home | Smart Home Security and Emergency Alert System

## Session 2 • 27 Dec 2026 • feature/relay-final

Home PWA and simulated protection lab built on the HTTPS hub at 1d1d5ed. The original electrical circuit and tests are unchanged. npm.cmd run build and npm.cmd run test:home passed. HTTPS two-profile Chrome ran at 390×844 and 1366×768. Cache only contained approved public shell files. Offline reload, revoke, PIN, SOS stub, acknowledgement and lab reset passed. Fixed a build collision with original electrical.ts by keeping both originals and using electrical-lab.ts. Verified 1150 VA, 575 W and PF 0.50 to 1e-8. Next • Add event-specific Android device receipts to AlertLink.kt and wireless.ts. Rebuild native debug APK, test TLS receipts, run full tests, package and recheck candidate.

## Current checkpoint • 27 Dec 2026 IST

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR. Use feature/relay-final. Baseline 8f76e06, public GitHub release 1.14. Session 1 fixture acceptance complete. Latest implementation checkpoint “Close camera resources on every Windows runtime exit”. All work stays local. Do not push, publish, discard changes or involve additional agents. Leave untracked deliverables/android/ and any unrelated installer alone. The prior test hold was lifted for local development. Physical phone pairing remains deferred.

Read AGENTS.md, Relay-Home-Codex.md, MASTER_PLAN.md, ARCHITECTURE.md, DECISIONS.md, PROGRESS.md, TEST_RESULTS.md and KNOWN_ISSUES.md. Preserve the original requirements in MASTER.md and [archived handoff](evidence/entry/handoff-v1.14.md). Current user direction takes precedence. One responsive Phantom-inspired homeowner web app for Android, iPhone and desktop. PWA and secure paired access are next. Windows owns local AI, tray startup and one-click installation. Preserve native Android, consent, privacy, offline, SOS and the separate 3D and electrical simulations.

## What survived

- The gate tracker, watch server, observation and incident contracts, Android event IDs and TLS tests are in ca2c08a. Windows RTSP, FFmpeg, CPU inference and recovery are in cf7e5a6. The responsive network camera editor is in d12d1bf. Foreground and tray integration are in 3472043.
- See [camera setup and manual checks](evidence/entry/hub-camera.md). The actual model detected a person in a public-domain still through the RTSP fixture. Directional events use labelled synthetic tracks. No household feed, phone, internet recipient, emergency service, physical pairing or overnight run was used.
- npm.cmd test passed 49/49. npm.cmd run build, typecheck, lint, test:gate, test:watch, test:tray and test:rtsp -- --browser passed. Native Android debug build passed. The original Windows release still matches its SHA-256.
- First packaged check passed Chrome assertions but an idle timer kept Node alive. The test-only process was stopped. scripts/windows/runtime.ts now closes the network camera and vision engine in finally, including verification exits. Rebuilt and verified Chrome, Edge, persistence, automatic tray startup with camera off, and shutdown. All three runs exited 0. No active test process or migration. See .relay-cache/fixed27-test-windows.log.

## Local candidates

- .relay-cache\one-click\Relay Home candidate.exe • Run the one-click application, choose Set up camera, then Network camera or recorder. The optional RTSP path requires FFmpeg on PATH. One authorized channel at a time. Only the isolated check mode was exercised for the packaged UI. The RTSP fixture used the development service and bundled worker.
- apps\android\android\app\build\outputs\apk\debug\app-debug.apk • Compiled only, no physical deployment. Preserve existing APKs. Never assume this is a signed release.

## Next action

From root check git status --short --branch, git log -6 --oneline, git diff, git diff --cached and inspect untracked names. Use node_modules\.bin\tsx.cmd --test tests/gate.test.ts tests/watch.test.ts as the quick restart check. Start Session 2 with a deterministic decision table in tests/watch.test.ts and explicit controller transitions in packages/core/src and apps/server/src/watch.ts. An isolated loss stays a fault, loss after intrusion is related without erasing the intrusion, family hints never clear an alarm and acknowledgement is separate from disarm. Then continue the mobile access, delivery, power and electrical acceptance checks in MASTER_PLAN.md. No equipment is needed for the deterministic controller tests.
