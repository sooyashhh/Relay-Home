# Relay Home | Smart Home Security and Emergency Alert System

## Session 3 work • 27 Dec 2026 • branch feature/relay-final

Fixed pairing button hover contrast and keyboard focus. Added retry coverage for a busy HTTPS port. Updated the WiFi homeowner guide, release notes and allowlist ZIP checks. 27 Dec • npm.cmd run build, lint, typecheck, test:qr -- --wifi passed. 4546 ms and 3406 ms for Chrome iPhone and Android user agents after trust setup. Standalone scan, busy port recovery, restart, revocation and disabled restart passed. Reviewed both corrected images. test:tray, test:rtsp -- --browser --bundled passed including loss and recovery, 5183 ms through DPAPI save. See .relay-cache/ship-qr.log and wfinal-test-*.log. Next • Confirm final --lan build and executable checks in .relay-cache/ship-package.log and ship-check.log, verify archive and record SHA-256.

## Current checkpoint • 27 Dec 2026 IST • Session 3 software complete

Root C:\Users\Suyashhh\Documents\ChatGPT\CPR on feature/relay-final. This run resumed a01e5a8. Latest production changes 8eafab3. Academic export and packaging scripts 0de00ba. Closing checkpoint “Record verified Session 3 archive and owner-deferred field acceptance”. No test process, migration, device approval or external publication is pending. Leave Opensky-0.9.18-win-x64-Setup.exe and deliverables/android/ untracked and untouched.

Start with git status --short --branch, git log -8 --oneline, git diff and git diff --cached. Read AGENTS.md, Relay-Home-Codex.md and all eight current memory files. MASTER.md and evidence/entry/handoff-v1.14.md preserve earlier decisions. One developer, no delegation. No publication, real camera, network discovery, physical pairing, identity enrollment or real notifications without owner authorization. The owner explicitly deferred hardware tests. Preserve the mobile-first Phantom-inspired PWA, background Windows AI, optional native Android, one active watch and separate simulations.

## Run and verify

- [Verified local ZIP](deliverables/RelayHome-Session-3.zip) contains 25 entries. Extract, read START HERE.txt and open Relay Home Session 3.exe on Windows x64. For this checkout use .relay-cache\one-click\Relay Home Session 3.exe directly. Start-Demo.cmd still runs public 1.14. Preserve that build, Session 2 and Preview. The debug APK is optional. Browser setup alone does not configure native alerts.
- [Current homeowner guide](deliverables/session-3/START-HERE.md), [walkthrough](evidence/entry/examiner.md), [results](evidence/entry/session-3-results.md), [test logs](TEST_RESULTS.md), [limitations](KNOWN_ISSUES.md). Editable drafts and PDFs in deliverables/session-3. Do not regenerate approved files in place.
- Quick check from the root with MongoDB and OpenSSL available. Run .\node_modules\.bin\tsx.cmd --test tests/group-tracking.test.ts tests/gate.test.ts tests/recorder.test.ts tests/homeowner.test.ts. For full checks see AGENTS.md. npm.cmd test passed 67/67. Build, typecheck, lint, browser, QR, camera, foreground, tray, host restart, Windows packaging, DPAPI retention and Android debug compilation passed. Earlier nested camera label lookup and slide subtitle validation failures were fixed and rechecked.
- Logs under .relay-cache/final3-*, s3bundle-*, s3proof-*, s3-android-final.log, evidence-check.log and last3tests.log. Browser images under .relay-cache/pwa and rtsp27. Do not include temporary trusted test certificates or local profiles in releases.

## Next acceptance step

Physical checks are owner-deferred. When authorized, time Show QR code through laptop approval on the actual iPhone and Android, install the PWA, reconnect after a hub restart and revoke one device. Check the native Android receiver separately while locked. A private HTTPS origin is mandatory. Existing Tailscale with HTTPS enabled is the automatic option. A managed LAN certificate remains supported. No certificate trust bypass. Record hardware, times and failures without secrets.

Then use Find my cameras on an authorized home adapter, verify recorder clock, ONVIF Media1 and RTSP profile, preview, explicit encrypted save, reconnect, PIN disarm and independent feed recovery. Verify charger transitions and an awake overnight run. Automatic startup is camera-off. No 24/7 readiness claim.

For further tracking work, start from packages/core/src/gate.ts and scripts/tracking-study.ts. Review separate labelled footage before adjusting the association cost. Equal-size actor substitutions and inside-only arrivals remain unresolved. Preserve the frozen cases and use new tuning and evaluation sets. In 144 synthetic scenes matching improved from 117 to 120 of 132 expected crossings, with 24 to 12 extras. This is separate from the 120-scene alert policy test. A repeated still confirmed four real CPU detections, not real crowd accuracy.

## History

- 31da005 froze the group baseline. cf63650 implemented joint assignment and expanded body capacity. 1fe534d added QR claims, laptop approval, optional private setup and individual revocation.
- d074e36 added recorder setup and Windows-protected recall. 8eafab3 added device and install settings, 3D practice, a desktop sidebar and tested packaging.
- 0de00ba exported reviewed drafts and verified storage. The local ZIP was allowlist-built, CRC checked and byte-compared with the source files. Share or publish only after authorization.
