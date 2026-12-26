# Relay Home | Smart Home Security and Emergency Alert System

## Current checkpoint • 27 Dec 2026 IST

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. Session 2 software verified at “Verify the packaged Session 2 hub and homeowner video path”. Started from 4f152a9. See [progress](PROGRESS.md) and [test results](TEST_RESULTS.md). Public 1.14 and Session 1 Windows files preserved. Leave unrelated Opensky installer and deliverables/android/ untracked. All work is local, one developer, no release, real messages or camera use. Owner deferred physical phone pairing.

Read AGENTS.md, Relay-Home-Codex.md and all eight memory files. Keep one Phantom-inspired PWA for mobile and desktop, local AI and startup on Windows, native Android features and separate simulations. Original requirements in MASTER.md and [old handoff](evidence/entry/handoff-v1.14.md). See [setup and rollback](evidence/entry/session-2.md). The candidate is .relay-cache\one-click\Relay Home Session 2.exe. Debug APK remains in apps/android/android/app/build/outputs/apk/debug. No migration or test process needs resuming.

Recheck with .\node_modules\.bin\tsx.cmd --test tests/response.test.ts tests/homeowner.test.ts tests/electrical-lab.test.ts. Run npm.cmd run build and npm.cmd run test:home for browser work. The first legacy browser run generated historical image paths. Fresh copies were saved in .relay-cache/s2-browser-proof, tracked originals restored and the isolated rerun passed with 14 cache files. Typecheck and lint passed.

## Next work

Begin the independent Session 3 controlled comparison in scripts/entry-evaluation.ts. Use the real gateTracker and identical synthetic observations for three policies. Record all denominators, missed entries, false positives, timing endpoints and raw CSV apart from existing evidence. Keep the fixture and physical evidence distinct. See MASTER_PLAN.md and KNOWN_ISSUES.md for outstanding mobile UX, academic and hardware checks.
