# Relay Home | Smart Home Security and Emergency Alert System

## Session 3 work • 27 Dec 2026 • branch feature/relay-final

Completed secondary PWA Hub device and install settings, sound choice, desktop sidebar and interactive practice using existing Plan. Verified Session 3 Windows build. 67/67 automated tests. npm.cmd run build, typecheck, lint, test:gate, test:watch, test:tray, test:launch, test:browser, test:home, test:qr and both --session3 Windows commands passed. 148986368 bytes, SHA-256 70b20b4fed6679180db8f4b06392967da236b62be48a1a86bdaf239afc716cee. Chrome, Edge and tray exited zero in 68575 ms total. QR 6290/4637 ms in final emulated run. Real ONNX on four copies of a still returned four quadrants 0.897/0.890/0.858/0.855, no motion proof. Logs .relay-cache/final3-*, s3bundle-* and last3tests.log. Next • Complete versioned editable deck and documentation, archive the verified build for easy access. Draft Word and PDF outputs in deliverables/session-3 passed six-page visual review.

## Current checkpoint • 27 Dec 2026 IST • Session 3 in progress

Work in C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. This run began at 4f152a9. Session 2 software completed at ee14fe3. Session 3 comparison cf8f1f7, current implementation 97b89cd. Final documentation checkpoint “Record preview acceptance and the five-minute examiner walkthrough”. All commits are local. No migration, pending build or active test requires resumption. Leave untracked Opensky-0.9.18-win-x64-Setup.exe and deliverables/android/ alone.

Read AGENTS.md, Relay-Home-Codex.md and all eight current memory files. Preserve the single mobile-first Phantom-inspired PWA, headless Windows AI and tray, native Android, one watch, consent, PIN, local operation, protected evidence, separate simulations and historical work. See MASTER.md and the [old handoff](evidence/entry/handoff-v1.14.md). Owner deferred physical pairing. No real camera, alerts, uploads, release, extra agents or remote Git writes.

## Start and verify

Open .relay-cache\one-click\Relay Home Preview.exe, choose Home app & browser access, open the homeowner app and connect with a single-use code. [Setup and rollback](evidence/entry/session-2.md) covers optional trusted HTTPS and FFmpeg. Native debug APK remains in apps/android/android/app/build/outputs/apk/debug. Prior Windows builds and historical art are intact. Start-Demo.cmd still targets public 1.14.

First check git status --short --branch, git diff, git diff --cached and git log -9 --oneline. Run .\node_modules\.bin\tsx.cmd --test tests/entry-evaluation.test.ts tests/response.test.ts tests/homeowner.test.ts tests/electrical-lab.test.ts. See [test results](TEST_RESULTS.md). npm.cmd test passed 59/59. Latest UI passed build, typecheck, lint, test:home, test:rtsp -- --browser and isolated build:windows / test:windows with --preview. Chrome, restored Edge and automatic tray startup passed. See .relay-cache/s3*.log, pwa and rtsp27. No physical phone, overnight run, reboot, camera or charger transition was verified. Never infer those results from a fixture.

## Next action

Continue Session 3 with a release evidence audit. Start from scripts/report-tables.ts and scripts/report.py. Build a separate versioned export for the [synthetic policy comparison](evidence/entry/synthetic-policy.md), then reuse the existing paper and presentation tooling without changing deliverables/report/results-v1.json or older exports. Check all 360 frozen CSV rows, the 31/10/19/60 directional counts and the sampled lab table against the tests. Keep the new report, editable slides and paper clearly marked draft until reviewed. [Examiner script, diagrams and viva prompts](evidence/entry/examiner.md) are ready for rehearsal.

The comparison exposed missed approaches and cross-person track swaps. Keep this evaluation set frozen. Validate improvements on separate labelled footage when authorized. The new placement and incident prompts explain the ambiguity. Follow [remaining UX, hardware and release checks](MASTER_PLAN.md) and [known issues](KNOWN_ISSUES.md). No automatic RTSP rearm on restart. Do not claim 24/7 readiness.
