# Relay Home | Smart Home Security and Emergency Alert System

## Current checkpoint • 27 Dec 2026 IST

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. Session 2 software verified at ee14fe3. Started from 4f152a9. See [progress](PROGRESS.md) and [test results](TEST_RESULTS.md). Public 1.14 and Session 1 Windows files preserved. Leave unrelated Opensky installer and deliverables/android/ untracked. All work is local, one developer, no release, real messages or camera use. Owner deferred physical phone pairing.

Read AGENTS.md, Relay-Home-Codex.md and all eight memory files. Keep one Phantom-inspired PWA for mobile and desktop, local AI and startup on Windows, native Android features and separate simulations. Original requirements in MASTER.md and [old handoff](evidence/entry/handoff-v1.14.md). See [setup and rollback](evidence/entry/session-2.md). The candidate is .relay-cache\one-click\Relay Home Session 2.exe. Debug APK remains in apps/android/android/app/build/outputs/apk/debug. No migration or test process needs resuming.

Recheck with .\node_modules\.bin\tsx.cmd --test tests/response.test.ts tests/homeowner.test.ts tests/electrical-lab.test.ts. Run npm.cmd run build and npm.cmd run test:home for browser work. The first legacy browser run generated historical image paths. Fresh copies were saved in .relay-cache/s2-browser-proof, tracked originals restored and the isolated rerun passed with 14 cache files. Typecheck and lint passed.

## Session 3 • synthetic comparison checkpoint

“Measure entry policy tradeoffs across 120 labelled replay scenes” added scripts/entry-evaluation.ts and scripts/run-entry-evaluation.ts. Run npm.cmd run evaluate:entry and compare .relay-cache/entry-evaluation/trials.csv with evidence/entry/synthetic-policy-trials.csv. 59/59 tests, typecheck and lint passed. The directional rule missed 19 entries and incorrectly joined two people on all 10 identity-swap trials. No live device validation. See [full findings](evidence/entry/synthetic-policy.md).

Next edit apps/web/home/main.tsx around GateEditor and incident details. Improve camera placement guidance, explain uncertain tracks, review narrow layouts, long events, keyboard and dialog focus in scripts/home-check.ts. Verify npm.cmd run build, npm.cmd run test:home and npm.cmd run test:rtsp -- --browser at both reference sizes. Keep the tested Session 2 executable intact. See MASTER_PLAN.md for remaining exports and [hardware gaps](KNOWN_ISSUES.md).

In progress after cf8f1f7 • Add placement and uncertain-track guidance, accessible dialog names and stale watch handling in apps/web/home. Exercise keyboard, narrow width, long labels and live state replacement via scripts/home-check.ts. Rebuild and recheck HTTPS and decoder paths. Preserve ee14fe3 one-click build.

Session 3 homeowner changes passed npm.cmd run build and test:home. Reviewed 320, 390 and 1366 pixel layouts and corrected the mobile sheet width. Await .relay-cache/s3finish-test-rtsp.log and s3win.log / s3verify.log for separate --preview. Next document five-minute examiner flow, diagrams and limitations in evidence/entry/examiner.md.
