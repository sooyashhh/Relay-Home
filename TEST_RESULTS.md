# Session 1 checks

27 Dec 2026, root PowerShell, main baseline 8f76e06. Existing lockfile and installed modules. npm.cmd run build passed with a chunk warning. npm.cmd test passed 45 of 45 with MongoDB. npm.cmd run lint passed. npm.cmd run typecheck failed TS7016 on onnxruntime-node, TS18046 on its output and TS2353 on fork options. Logs .relay-cache/base27-*.log.
After fixing types in Windows and Android, npm.cmd run typecheck and npm.cmd run lint both passed. Local H.264 MediaMTX/FFmpeg smoke probe decoded 692224 RGBA bytes and YOLOX CPU returned one person (0.92588). Full fixture script follows.

npm.cmd test passed 48/48 including TLS loopback and synthetic crossing tests. npm.cmd run typecheck and npm.cmd run lint passed. See .relay-cache/gate27-*.log. No physical phone or camera tested.

Root .\scripts\build-android.ps1 passed (153063792 byte debug APK). .\scripts\rtsp-fixture.ps1 and npm.cmd run test:rtsp passed after correcting a false visionLost on the first reconnected frame. 13 s still H.264, CPU score 0.92588, one fault and local tone callback, Mongo linkage, fresh recovery, PIN stop. Logs .relay-cache/rtsp2.log, android27.log. npm.cmd run typecheck and lint passed. No real camera, recipients or physical pairing.

npm.cmd run build and npm.cmd run test:rtsp -- --browser passed. Checked 390×844 and 1366×768 screenshots, keyboard and pointer changes, armed without tabs for 7.2 s, reopen, one explained synthetic entry persisted despite duplicate pulse and PIN disarm. See .relay-cache/rtsp-ui2.log. Corrected inline channel help and redundant header controls. Recheck final mobile header selector.

npm.cmd run build, typecheck, lint, test:gate, test:watch, test:tray and test:rtsp -- --browser passed. npm.cmd test passed 49/49. Inspected command layout and corrected stale Away guidance and overlapping controls on 390 px. Logs .relay-cache/verify27-*, candidate27-*, integrate-*. No real devices tested.

Windows candidate verification first passed the Chrome assertions and shut down MongoDB, then stalled on the RTSP timer. The isolated test Node process was stopped after confirming its parent, path, --check argument and database shutdown. Moved camera and vision cleanup into show() finally for every exit. npm.cmd run typecheck and npm.cmd run lint passed again. npm.cmd run build:windows -- --candidate produced a 143168000 byte executable. See .relay-cache/fixed27-*.log.

npm.cmd run test:windows -- --candidate passed in 58,724 ms. Fresh Chrome, restored Edge, busy port, paired test views, 3D replay, local database shutdown and automatic tray startup with no camera or windows. All three process exits were zero. Candidate SHA-256 e106cbdf806e4d045ca16059a252a7f63c0112fbfc6bf0de5f5c816bec827c57. Original 1.14 still matches 7015f31972d897e88a640cfdce13ff492df8c13597941b4e7d644304871f4186. Test logs .relay-cache/fixed27-*.log. The camera and phone checks were isolated fixtures, with no household source, phone pairing or external destination.

## Session 2 checks • 27 Dec 2026

7/7 restart checks and 11/11 node_modules\.bin\tsx.cmd --test tests/response.test.ts tests/watch.test.ts tests/gate.test.ts passed. npm.cmd run typecheck and lint passed. Isolated MongoDB and local retry stub only.

node_modules\.bin\tsx.cmd --test tests/homeowner.test.ts passed 2/2. Real Windows Forms SystemInformation.PowerStatus.PowerLineStatus returned Online. Simulated debounce checks passed. Typecheck passed. Fixed one unused callback argument and targeted ESLint passed.

npm.cmd run build and npm.cmd run test:home passed. HTTPS two-profile Chrome ran at 390×844 and 1366×768. Cache only contained approved public shell files. Offline reload, revoke, PIN, SOS stub, acknowledgement and lab reset passed. Fixed a build collision with original electrical.ts by keeping both originals and using electrical-lab.ts. Verified 1150 VA, 575 W and PF 0.50 to 1e-8.

npm.cmd test passed 57/57. npm.cmd run typecheck and lint passed. .\scripts\build-android.ps1 succeeded in 1m 43s with a 153063792 byte debug APK. No device installed, paired or messaged.

npm.cmd run build:windows -- --session2 and npm.cmd run test:windows -- --session2 passed. 143255040 bytes, SHA-256 690529a7da29a4f7492bac3aab65749e6d516447c4cabf27e2a914e5095f99d7. Three zero exits in 100098 ms. Fresh Chrome and restored Edge each checked PWA access, 575 W and revocation alongside the legacy 3D trial. Busy port, saved data, camera-off tray startup and clean shutdown passed. Rechecked unchanged SHA-256 values for Session 1 and 1.14. See .relay-cache/s2pack-*.log.

npm.cmd run test:rtsp -- --browser passed. CPU confidence 0.92588 on the static loopback source. Separate homeowner profile saw the 416 px feed and person after setup closed. Verified 13 s stationary hold, single fault and recovery, synthetic entry and PIN stop. test:gate, test:watch, test:tray, test:launch and test:browser passed. After isolating browser captures, test:browser again passed with 14 cache files and no tracked image changes. Typecheck and lint passed. See .relay-cache/s2reg-*, s2last-* and s2isolated-*.

## Session 3 synthetic policy evaluation

npm.cmd run evaluate:entry completed 120 cases × 3 policies. [Results and method](evidence/entry/synthetic-policy.md). Directional TP/FP/FN/TN 31/10/19/60. Motion 50/60/0/10 and person 50/50/0/20. No detector inference or hardware trial in this experiment. npm.cmd test passed 59/59 including independent label, timing and controller replay checks. npm.cmd run typecheck and npm.cmd run lint passed. Logs .relay-cache/s3controlled-*.log.

npm.cmd run build and test:home passed on the updated UI. Keyboard disclosure and Escape restored focus. The 320 px screenshot revealed browser default dialog margins. Corrected the width, asserted exactly 320 px with no internal horizontal overflow and inspected the corrected image. An external disarm while entering a PIN closed the pending prompt. Logs .relay-cache/s3home.log and .relay-cache/s3built.log.

Session 3 preview 97b89cd • npm.cmd run typecheck, lint and test:rtsp -- --browser passed on final source. Separate browser received a 416 px RTSP fixture frame and CPU person result (0.92581). Synthetic entry persistence, loss, recovery and PIN disarm passed. npm.cmd run build:windows -- --preview and npm.cmd run test:windows -- --preview passed. 143255552 bytes, SHA-256 3804890541c33c9119c42f38dba58e0657c6773b31fe2312d05260e2486e8f4e. Three zero exits in 79,728 ms with fresh Chrome, restored Edge, both PWA checks, busy port, simulation and automatic tray start. Session 2 SHA-256 unchanged. Logs .relay-cache/s3win.log, s3verify.log and s3finish-*.log. Independently recounted 360 CSV rows and matched all three confusion matrices. Checked local guide links. No physical rehearsal.

10/10 restart tests passed. .\\node_modules\\.bin\\tsx.cmd scripts/tracking-study.ts checked the 360 previous decisions, 1e-8 lab reference and 144 new cases. First run imported legacy electrical model. Corrected to electrical-lab.ts. Baseline saved without tuning.

10/10 group-tracking, gate and entry-evaluation tests passed including two-way movement, changed order, gaps, displacement and scale replacement.

144 identical hashed inputs. Exact scene counts rose 105 to 120. Correct crossings rose 117 to 120 of 132. Extras fell 24 to 12. Legacy replay TP/FP/FN/TN 33/10/17/60. 3/3 homeowner tests and QR browser workflow passed for two Chrome device profiles after opening Theft watch in the test console. No real phones.

npm.cmd run test:rtsp -- --browser passed discovery through DPAPI save in 3309 ms on a loopback test recorder. Real H.264 decoding, CPU detection, recall, deletion and manual fallback passed. Corrected the select locator after the first nested-label lookup timed out. New QR test also reopens the Mongo database and restores HTTPS on the same origin before revocation.

67/67 automated tests. npm.cmd run build, typecheck, lint, test:gate, test:watch, test:tray, test:launch, test:browser, test:home, test:qr and both --session3 Windows commands passed. 148986368 bytes, SHA-256 70b20b4fed6679180db8f4b06392967da236b62be48a1a86bdaf239afc716cee. Chrome, Edge and tray exited zero in 68575 ms total. QR 6290/4637 ms in final emulated run. Real ONNX on four copies of a still returned four quadrants 0.897/0.890/0.858/0.855, no motion proof. Logs .relay-cache/final3-*, s3bundle-* and last3tests.log.

Final Android debug build succeeded in 63 s (153063792 bytes). scripts/evidence-check.ts passed real user-scoped Windows encryption, opt-in restrictions, deduplication, 21 saves, 20 retained, reopen, expiration and removal. Final recorder timing 5204 ms on loopback. Word exported four engineering and two research pages. Reviewed six page renders and seven deck renders. Deck passed layout and package validators after fixing subtitle punctuation. Post-export typecheck and lint passed.

## Session 3 local archive

python scripts/session3-archive.py passed 25-entry membership, CRC and per-entry SHA-256 checks. deliverables/RelayHome-Session-3.zip is 303033432 bytes. SHA-256 1553fe8a3c5d7bfbb88324e4844297056b7b72d9b533f5ac73f4cca33bf102c1. Rechecked the unchanged Preview, Session 2 and 1.14 executables. No device or externally delivered message was used. Visual review covered 320 px dialog fit, 390×844 phone, 1366×768 desktop, device help and 3D practice. Scripts verified actual browser actions. No physical Safari run.

27 Dec • restart 13/13, python scripts/windows/decoder.py, npm.cmd run build and npm.cmd run test:rtsp -- --browser --bundled passed. Loopback discovery through DPAPI save 4005 ms. H.264 image, ONNX, interruption, restart, browser continuity, UI and PIN passed. Developer FFmpeg published the fixture only.

27 Dec • npm.cmd test 67/67, build, typecheck, lint, test:qr, test:qr -- --wifi passed. Fixed two setup test navigation timeouts. Verified untrusted rejection and CA chain with Node. Chrome pinned only the fixture key. iPhone/Android UA approval in 7486/7700 ms excluding initial trust. Confirmed listener restart, revocation, turn-off, private routes, browser-code rejection and 390/1366 layouts. No physical test.

27 Dec • typecheck and lint passed. 67/67, test:home, gate, watch, browser, launch, debug Android build and isolated --lan EXE (68,296 ms) passed. test:qr -- --wifi used generated camera frames for standalone approval. Physical phone still deferred.

27 Dec • npm.cmd run build, lint, typecheck, test:qr -- --wifi passed. 4546 ms and 3406 ms for Chrome iPhone and Android user agents after trust setup. Standalone scan, busy port recovery, restart, revocation and disabled restart passed. Reviewed both corrected images. test:tray, test:rtsp -- --browser --bundled passed including loss and recovery, 5183 ms through DPAPI save. See .relay-cache/ship-qr.log and wfinal-test-*.log.

## WiFi release • 27 Dec 2026

The final app at a34a98e passed npm.cmd run build:windows -- --lan and npm.cmd run test:windows -- --lan. Windows x64 executable 221649408 bytes, SHA-256 7f0c3c8feecd7b6cdbabca3894ed5cc8a03e3ea43fd9ee4b7025706606b959b1. PATH restricted to Windows System32. Fresh Chrome, restored Edge and camera-off tray exited zero in 89619 ms total. Verified generated BMP from bundled FFmpeg, HTTPS enable and turn off on loopback, homeowner lab and revocation, persistence, 3D, local Mongo and shutdown. Compared all 495 extracted files byte-for-byte. Previous Session 3 archive and 1.14 executable hashes unchanged. Logs .relay-cache/ship-{package,check,bytes}.log. Debug Android APK rebuilt in 39 s, 153063792 bytes. Physical Android, Safari, household recorder, charger changes, overnight and field timing pending.

python scripts/session3-archive.py WiFi verified 26 entries, CRC and per-file hashes. ZIP 375888005 bytes, SHA-256 619521b6eb3f969faba165337656a005687e5b0c6c203a4c79319f3d38343ffc. See .relay-cache/ship-archive.log.

npm.cmd run test:phone passed on isolated TLS and Mongo with CPU person inference, quiet presence, obstruction, protected JPEG, interruption, restart, PIN, changed-area proxy, door visitor, window arming, owner/size/sequence rejection and revocation. No physical camera. See .relay-cache/phone2-test-phone.log.

npm.cmd run test:phone-ui passed two mobile Chrome profiles over real HTTPS with generated camera data, separate laptop viewer, stop/resume, detection settings and PIN disarm. Reviewed mobile and desktop images. npm.cmd run test:phone passed a translated public-domain still through HTTPS and real ONNX inference to exactly one tracked entry. Corrected useRef and unused test variable, typecheck and lint passed. Minor warning copy updated after this run.

27 Dec • npm.cmd run build:windows -- --phone and npm.cmd run test:windows -- --phone passed. Restricted PATH, Chrome, restored Edge, generated HTTPS phone preview, PWA, 3D, tray camera-off and shutdown in 113893 ms. 221656576 bytes. SHA-256 78ee4e83c7c5534c7314da1ee7dad73bbd04cefb670e95cb61a50b0cc1bd9dee. npm.cmd test 67/67, followed by 6/6 new Wi-Fi frame tests. QR, browser camera, offline PWA, launch, typecheck and lint passed. Screenshots inspected for 390, 1366 and packaged preview.

npm.cmd test 73/73, typecheck and lint passed. test:phone-ui passed blocked camera permission, retry, both Chromium profiles, stream restart, PIN disarm and immediate grant removal during preview. Verified frame channel and portrait padding, window/door timers and all 495 extracted files. Previous WiFi ZIP, EXE and unchanged optional APK match. See .relay-cache/pfinal-*.log.

27 Dec 2026 • Final test:phone passed again, including the controlled inward crossing and immediate revocation. test:tray passed camera heartbeats after both windows closed, reopen, disarm and camera off. test:browser passed the Chrome kitchen drill, silent replay and incident correlation. Logs in .relay-cache/pcam-test-{tray,browser}.log and .relay-cache/pfinal-test-phone.log.

27 Dec 2026 • python scripts/session3-archive.py Phone passed the payload assertions, exact allowlist, CRC and all file digests for 26 members. Get-FileHash deliverables/RelayHome-Phone.zip matched the sidecar. 375903628 bytes, SHA-256 982c0db926f66bd9eace97ab58a01d5ed2bcbbda9ad282ac7cf1569fe3578fc6. See .relay-cache/pfinal-archive.log. Archive contains the pre-seal test record. This verification was added after sealing.

27 Dec • Resume checks passed 10/10 group, gate and entry-evaluation and npm.cmd run test:phone (.relay-cache/resume27-*.log). python scripts/caviar.py development verified four file pairs and read 5343 contiguous labelled frames. Targeted ESLint passed for caviar-inference.ts.
Development inference passed .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts development, 330 + 329 + 77 + 333 sampled frames. See .relay-cache/caviar/dev.log.

Development reference tests 3/3 passed, including mirrored direction, ID replacement, gaps, jitter, duplicates and timing extremes. Initial full-view replay • 13/13 manual-position matches with 1 extra, 9/13 CPU matches with 0 extras. Misses occur during overlapping groups. Source time delays exclude processing and delivery. Targeted ESLint passed.

Development --center returned 7 matches, 6 misses, 0 extras and 920 ms median. Separate 250 ms synthetic curved paths reproduced one false alert at y=0.91 beyond the 0.88 endpoint and a miss at y=0.835 inside it. No evaluation inference run yet.

Curved bypass initially failed (geometry-red.log). After fixes 15/15 tracking and reference tests passed (geometry-green.log). scripts/tracking-study.ts verified 360 historical decisions and generated 144 identical rows compared to tracking-session3.csv. Development full-view counts unaltered. No threshold tuning.

## Phone Tracking • 27 Dec 2026 IST

Frozen at 8f8fdbd. python scripts/caviar.py evaluation, .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts evaluation and .\node_modules\.bin\tsx.cmd scripts/run-caviar.ts evaluation passed. Independent chronological matching checked 40 output rows across development, crop and evaluation. Held-out CPU TP/FP/FN 13/0/4, 76.5% recall, median 920 ms, p95 1280 ms. Manual boxes 17/0/0. [Method and caveats](evidence/entry/caviar-study.md). No physical devices.

npm.cmd run typecheck, lint, build and npm.cmd test passed 78/78, zero skipped. Existing Vite chunk warning. npm.cmd run test:gate, test:phone, test:phone-ui and test:rtsp -- --browser --bundled passed. Loopback recorder discovery to encrypted save 8228 ms. Verified independent live-view browser, H.264 inference, one loss and recovery, PIN and separate synthetic crossing. Logs .relay-cache/g27-*.log.

npm.cmd run build:windows -- --phone and npm.cmd run test:windows -- --phone passed. 221656576 bytes SHA-256 2c207035be923aabfc0f2b870c4ee6947271e5f23046fd11110b5a5a3dbbf8ca. Isolated Chrome, restored Edge and tray startup passed with three clean exits in 101925 ms. Verified 495 payload entries, CRC, absence of raw study media and prior Phone ZIP digest. Original binary and payload archived under .relay-cache/rollback-71e3563.

python scripts/session3-archive.py Phone-Tracking verified exactly 31 entries, CRC, three frozen CSV digests and member hashes. 375922519 bytes, independent Get-FileHash SHA-256 e1b88da2794e123fa8a87f0ef8fb9be90438b22cde4d5fdfcd67f26820421245. Verified 495 extracted members, EXE equality with the isolated test instance, setup text and unchanged optional APK. See .relay-cache/g27-archive.log and g27-bytes.log. This closing record follows archive creation.

15/15 restart checks. New development split sampled 1095 frames on CPU. Baseline 8 matches, 1 extra, 3 misses including 2 of 4 temporally close crossings. Baseline and unchanged candidate identical. Held-out footage downloaded and hashed only.

18/18 targeted tests including weak-only rejection, gaps, group reassociation, ordering and independent suppression. 144 synthetic rows unchanged. .relay-cache/crowd/unit.log and crowd-dev-events.csv. Development results only.

First attempt on 8 Lisbon clips TP/FP/FN 24/3/7 vs original 23/4/8. Close 3/6 both. Archived evaluation declined to 12/17. Reconciled paths now 14/17, previous development 9/13. New Lisbon counts unchanged after fallback. 19/19 targeted checks and 144 unchanged rows. Save split boundaries before evaluating Grenoble.

Grenoble final 5 clips, 717 samples, TP/FP/FN 1/0/10 both versions. Precision 100% on one report, recall 9.09%, 0/4 close. Eight new Lisbon comparison clips candidate TP/FP/FN 24/3/7 and 3/6 close. See evidence/entry/crowd-study.md. python scripts/crowd-audit.py passed. Prior sets preserved by clip and direction. npm.cmd test 82/82, typecheck, lint and build passed. Full tests use fixtures only.

27 Dec • npm.cmd test passed 84/84, including 48 distinct intrusions and 12 recoveries over synthetic 24 h. First 300 s replay exposed lost fault history in the collector. After correction, RELAY_CCTV_SECONDS=300 RELAY_CCTV_UNATTENDED=1 Test-CCTV.cmd -Offline passed in run-1798366379438. 25 H.264 + 31 delayed HEVC intrusions linked, recovery 6.48 s, working set 538–777 MiB, mean CPU 1.39 cores. Real worker loitering and directional suppression passed. See evidence/entry/cctv-performance.md and cctv-public.json. Remote smoke reached Leone25 in 5932 ms, Wowza rejected SETUP with 403.

27 Dec • python scripts/crowd-audit.py passed both old regression splits. python scripts/crowd-box-audit.py reproduced the CSV byte-for-byte. On 2532 comparison samples the common detector scored 3006 TP, 459 FP, 1820 FN and 612/1111 overlapping. On 717 fresh lobby samples it scored 12 TP, 10 FP, 1395 FN and 2/366 overlapping. See evidence/entry/crowd-study.md for definitions.

27 Dec • Repeated 300 s virtual test run-1798366750740 passed. 27 + 33 linked replay intrusions, 6.73 s recovery, 518–654 MiB. python scripts/caviar.py crowd-fresh validated all six XML sequences and pinned inputs. Detector scoring pending.

27 Dec • Test-CCTV.cmd run-1798367117460 stopped at 461315 ms when the Get-CimInstance call exceeded its timeout. A direct Win32 parent and known-child sample took 167 ms. python scripts/cctv-report-test.py passed 7/7. Both archived 300 s reports passed new checks. Failed reports rejected. The initial public smoke lacks a CPU rate and is excluded from endurance evidence. npm.cmd run typecheck, lint and 21/21 focused tests passed. Full suite 84/84.

27 Dec • ffprobe -count_frames found 612, 1056, 1380, 552, 552 and 432 frames for the six additional Grenoble sequences. Each XML has one fewer. Walk2 produced 211 labelled samples after excluding the extra frame. Hannover HTTPS range and ZIP checks in progress.

27 Dec • python scripts/detector-study.py and python scripts/detector-audit.py checked 124 scene/direction/model rows. Tiny lost one match each in TwoEnterShop2front left, OneLeaveShopReenter2front right and OneStopEnter2front left. python scripts/hannover-check.py and python scripts/hannover-score.py checked 40 independently selected images. Nano 144/37/327 TP/FP/FN, Tiny 182/32/289. See evidence/entry/detector-study.md. npm.cmd run typecheck, lint, test (84/84) and build passed again. Windows --phone packaged smoke passed Chrome, Edge and automatic tray, all clean exits in 157852 ms. Checked all 495 extracted files.

27 Dec • scripts/cctv-codec-study.ts ran twice with identical cctv-codec.csv SHA-256 b1107ff7934c1b9e1d4e4b23b1ad1cb11a093522e1a85f7764d830b983ea7d3b. H.264 matched 2, 3, 3 and dim HEVC 3, 2 of the same three crossings. No extras. Fixed an unused loop binding, reran typecheck, lint and 84/84 tests. Verified first push with git ls-remote and GitHub API at 07ec606. The default push returned 401, then succeeded with the existing signed-in GitHub CLI helper and HTTP/1.1.

27 Dec • $env:RELAY_CCTV_SECONDS=1800 and $env:RELAY_CCTV_UNATTENDED=1 followed by .\Test-CCTV.cmd -Offline passed. 1800.16 s, 178 samples, 524–788 MiB, mean 1.60 cores over 175 comparable intervals. Median first/last 35 samples 701/596 MiB. 10187 + 9965 worker checks, no worker errors. 147 + 197 replay intrusions linked, 6.01/5.98 decoded fps. Dim publisher fault confirmed after 5.09 s including hold, recovered after 6.98 s. Loitering, directional suppression and night preview passed. Reviewed sanitized run-1798367740941. See evidence/entry/cctv-endurance.md.

27 Dec • python scripts/session3-archive.py Phone-Tracking-Crowd passed CRC, membership and SHA-256 for 52 entries. 376209944 bytes, independently verified 6381c12274f0052f9d55df7d2f541ccb89ba04908d69b94fd557a4e746777508. Confirmed Windows executable SHA-256 711a6fd713a81c6cac3ddf228d2a9b79437df80e3ef91981608d7fdaa9a68ec9, unchanged optional APK, current setup guide and no study footage. Closing record follows archive creation.

27 Dec • Resumed a05c6aa. Local and remote feature branch agree. NVIDIA reports RTX 4050 Laptop 6141 MiB. Node ONNX Runtime lists CPU and DML. Execution still to be measured.

Review • DXGI index 0 NVIDIA RTX 4050. Warmup experiment with official YOLOX-S on DirectML produced 8400 rows × 85 values. Open 3267 ms, 12 inferences 265 ms including first sample. Process ID verified via nvidia-smi. Eight new CAVIAR files and labels prepared.

Review • scripts/recovery-check.ps1 passed clean launch → isolated Node termination → restart → isolated Mongo termination → disarmed restart → planned quit. Verified retry cap and cancellation. Corrected compiler path separators and exclusive lockfile access in the harness. tests/recovery-gate.test.ts passed real invalid-adapter CPU fallback, pinning and recovery gates 3/3.

27 Dec • npm.cmd run test:qr -- --wifi passed. QR decode through approval took 9.855 s and 10.147 s on iPhone and Android profiles, excluding trust. Adapter disappearance, TLS continuity, busy port, QR camera fixture, proof, restart and removal passed. tsx scripts/managed-phone-check.ts passed delayed keys, invalid host, trust, concurrency and shutdown. Typecheck, lint, 87/87 and build passed. Isolated recovery-check.ps1 passed again after runtime edits.

27 Dec • review-inference.ts 0 confirmed RTX 4050 via nvidia-smi. review-score.ts and review-audit.py passed 312 rows including identical historical Nano times. Eight new clips M 26 correct / 0 extra / 10 missed vs Nano 17 / 0 / 19. See evidence/entry/review-study.md and CSVs for both sites, box precision and latency.

27 Dec • Test-CCTV.cmd -Offline, 180 s, DML required on adapter 0. 1,078 entrance, 990 dim, 74 night and 97 presence checks. 33 linked intrusions, 5.92 s recovery, 18 resource samples, peak 1,205 MiB. Night preview only.

27 Dec • HTTPS replay gave exactly one inward incident on CPU (86 baseline samples) and on RTX (92 M samples). First 65 s Grenoble RTSP regression passed Browse2 388 and LeftBag 382 worker checks, two and three linked intrusions respectively. First 120 s M run passed 26 linked intrusions then failed on night preview, 74/75 replies. Added startup timing and separate cold preview handling. All review CSVs reproduced exactly.

After cold preview isolation, npm.cmd run typecheck, lint and test passed (90/90). Production build passed with the existing large practice bundle warning.

27 Dec • recovery-check.ps1 passed with the real hub, fixture Mongo, two abnormal exits, disarmed recovery, clean quit, a separate --auto process from another working directory, unchanged WiredTiger creation time, retry cap and cancellation.

27 Dec • The repeat 120 s M run recovered in 7.87 s and linked 25 intrusion events, but cancelled in-flight worker requests during teardown and selected a concurrent report. Superseded by strict rerun. With RELAY_REQUIRE_M=1 and DML required, 60 s Test-CCTV.cmd -Offline and 65 s --grenoble-only passed concurrently. Standard replay 358 entrance, 290 dim, 96 presence, 76 night, 12 linked, 6.789 s recovery, peak 1,700 MiB. Browse2 and LeftBag 393 + 389 checks and 2 + 3 linked. No late failures. See evidence/entry/review-cctv-metrics.json and review-grenoble-metrics.json. GPU HTTPS repeat passed 91 M checks with one incident. Typecheck and lint passed again. python scripts/cctv-report-test.py 10/10.

27 Dec • Gate and recovery fast tests 11/11. python scripts/review-inputs.py --night verified hashes and stream geometry, 1,050 + 525 frames and 47,557 + 5,325 active labels. python scripts/review-adapters.py confirmed NVIDIA RTX 4050 at index 0.

Night study 2bfc6fc protocol. RTX 4050 confirmed. Night Nano/M/crops correct 3/3/5 of 7 with 6/8/7 extras. Street 10/11/10 of 13, no extras. All 39 prior clip result tables identical. Typecheck, lint, 94 tests and build passed. Full tables and timings in evidence/entry/night-study.md.

5/5 night-study tests including replacement, near motion and occlusion passed. MOT20 validation counted 19,870 and 313,658 active labels at 25 Hz.

MOT20 567 new samples. Nano baseline 18 correct / 26 extra / 58 missed, bounded 11 / 13 / 65. M baseline 27 / 23 / 49, bounded 12 / 19 / 64. Original MOT17 result files reproduced exactly. See evidence/entry/motion-study.md.

27 Dec • npm.cmd run typecheck, lint, test 95/95 and build passed with existing chunk warning. test:home PWA checked normal, full, retained, paused, blocked arming and recovered states. Verified /home/ Chrome at 390×844 and 1366×768 after moving the message above the preview. test:phone-ui iPhone and Android profiles and test:rtsp -- --browser --bundled passed. test:phone -- --coverage sent a fixed MOT17-04 frame over isolated HTTPS, reached 12 CPU boxes, retained the flag at one and cleared without arming. Standard phone incident, encrypted evidence, loss, recovery, PIN and revocation checks passed.

28 Dec • python scripts/cctv-report-test.py 18/18. Short recorded GPU control passes at 60 seconds and fails at 1800. Test-CCTV-GPU.cmd -Adapter 31 correctly exited 1 before starting replay on this machine.

28 Dec • managed-phone-check.ts passed loopback TLS renewal, wrong key, reconnect, revocation and shutdown. Typecheck, lint, 95/95 unit, build, test:qr -- --wifi passed. Simulated iPhone/Android scan to approval 7.76/8.10 s excluding first trust. Practice chunk warning remains.

python scripts/personpath.py passed. 75 + 153 + 141 + 87 = 456 time-aligned samples. No model output used to select scenes.

Historical tsx scripts/night-study.ts --score with and without --motion and scripts/motion-score.ts reproduced the archives. Flat FFmpeg select failed on 153 indices. Grouped preflight decoded exactly 456 frames.

scripts/worker-recovery-check.ts failed before the change with undefined backend, passed after it on two forced child exits, actual Nano detection above 0.7 twice and unchanged parent environment. Typecheck, lint, 95/95 tests and build passed.

Run 1798398942332 from 97f9344 verified by python scripts/cctv_gpu.py run-1798398942332. 1800.11 s, 178 paired samples, 10.35 s largest progress gap, 664–1642 MiB, 0.54 mean cores, 6.747 s recovery. No unanswered calls or CPU fallback.

28 Dec • See evidence/entry/personpath.md. Nano 37/9/30 correct/extra/missed vs 33/10/34 before. M unchanged 35/9/32. 96/96, typecheck, lint, build, test:home, bundled RTSP browser, phone --coverage --personpath and phone-ui passed. Verified 390/1366 px views. Post-fix 60 s GPU run had 829 replies and 15 linked events.

Before inference, scripts/motion-score.ts --personpath and scripts/personpath-audit.py matched both archived tables. python scripts/personpath.py --tracks verified 199, 183 and 95 samples.

Before measurement 101/101 tests, typecheck and lint passed including five person-tracks cases. No carrier camera or private images.

Frozen 691d70e scored 477 frames. Both models passed predeclared display gates. The 188 prior timelines matched exactly. Design validation pending.

Frozen fresh night recall Nano 29.3% to 31.7% and M 43.2% to 44.7%. Correct night links rose by 170 and 119, wrong links by 37 and 20. HTTPS test passed. 101/101, typecheck, lint, build passed before layout revision.

28 Dec PWA • build, test:home, test:phone-ui passed. Repaired an initial 320 px control overlay and licence-cache allowlist failure. Added strict cached WOFF2 and OFL assertions. scripts/monitor-layout.ts checked Chrome layouts at 320×700, 390×844, 768×1024, 1024×768 and 1366×768, 44 px minimum visible button/summary/select bounds, keyboard, opaque high contrast, reduced motion, portrait ratio, clear view and local requests. 59 local requestAnimationFrame intervals p50/p95 7.0/7.1 ms during a replay still. No device performance claim.

28 Dec • 101/101, build, typecheck, lint, worker recovery, QR --wifi, foreground/tray gate, --browser --bundled RTSP with simulated ONVIF/DPAPI and reconnect passed. Old night and motion CSVs unchanged. Archived rejected M boundary result remains rejected. All 200 deployed timelines and 12 display-count rows exact. Concurrent CPU RTSP/HTTPS and checks under a running GPU soak produced 16/50 eligible RTSP frames, five hints with no rendered marker and ECONNRESET in the HTTPS test after translation. Isolated unchanged RTSP checks passed 50 eligible samples, peak seven people, 19 hints, visible key, no watch events, successful teardown. Async phone replay passed CPU 199/199 directional calls, 51 tentative observations, four full-height entries, crowd, revocation and recovery. These are timing-dependent integration counts.

30-minute GPU endurance • .\Test-CCTV-GPU.cmd and python scripts/cctv_gpu.py run-1798406140648 passed. Two isolated replay hubs for 1800.03 s, 19,986 DirectML + M worker checks including controls, 411 replay entries linked, 178 resource samples. First/last median working sets 761/770 MiB. Observed fault at 5.12 s, reconnect 5.95 s after publisher restart. No fallback. See evidence/entry/night-tracks-soak.md. This was a short virtual test. Overnight and physical hardware remain outstanding.

HTTPS replay • npm.cmd run test:phone -- --coverage --tracks --personpath passed on CPU. For M set RELAY_PERSON_PROVIDER=dml:0, RELAY_DIRECTIONAL_MODELS to the absolute .relay-cache/review path and RELAY_REQUIRE_M=1 for npm.cmd run test:phone -- --tracks --personpath in a disposable shell. Both passed. On 169, 199/199 directional checks with 51 Nano vs 63 M tentative observations sampled. No M fallback. The separate 63 replay produced four CPU vs two M entry events. Timing-dependent integration counts, not accuracy. Logs cpu29-async.log and gpu29-169.log. No tests or migrations pending in the background.

Final PWA rerun • 50 aligned RTSP samples, peak nine confirmed, 22 tentative markers sampled, UI label and clean stop. Local Chrome 59 frame intervals p50/p95 6.9/7.1 ms. Browser, watch, phone UI, home, 18/18 report checks passed. External CCTV, private devices and overnight tests excluded.

Pre-fix delayed stress on e3e468b • 9 eligible reads out of 814, peak six confirmed, two tentative, no browser marker. HTTPS passed all 199 night calls. Peak process tree 1957 MiB. Raw run cpu-1798408402297. No prior ECONNRESET reproduced.

28 Dec • Controlled 200 ms worker delay rerun with overlapping real CPU replays passed 192 aligned observations in 45.02 s, 69 tentative and visible UI. First 50 at 13.714 s. No residential footage received or scored.

python scripts/personpath.py --low-light verified sizes and SHA for 408 fresh grid samples. tsx scripts/cpu-profile.ts showed identical boxes and scores for those 60 separate PP169 regression frames, median of two CPU totals 2226.5 ms for one thread vs 4422 ms for two. One-thread p95 latency 49.5–51.4 ms vs 28.4–38.7 ms.

CPU baseline 45be07c • tsx scripts/cpu-load.ts on Windows with separate real CPU RTSP and HTTPS replay hubs and >20 s overlap. In 45 s of night preview, native 187 → 222 aligned reads. Approximate process-tree CPU 160.09 → 129.89 seconds, elapsed 97.74 → 104.89 s and peak working set 1712 → 1710 MiB. 197/199 Nano calls on final timed upload vs 199 before, 4 full-height entries both. Controlled --slow-worker adds a 200 ms response floor after real inference. Failed before (9 in 65 s without visible marker), passed after (177 in 45.04 s, 53 tentative, first 50 at 15.746 s, rendered and cleared, 199/199 phone calls). Logs .relay-cache/review/{slow,extended}-{before,single}30.log. No repeated HTTPS reset. No capacity or field claim.

28 Dec • PP157,195,196,222 verified 408 frames. Night M display recall 38.99% → 39.15% and precision 83.61% → 83.67%. No gain in PP222. PP196 gained one. 105/105 unit and integration checks, typecheck and lint passed prior to final wiring. See evidence/entry/low-light.md.

28 Dec • npm run test:hall exercised 75 real CPU samples from the known PP63 test clip and produced four predictions at the default gate. Offline reload, invalid labels, digest mismatch, empty labels, negative scoring, play, pause, seek, overlays and no live incident passed. Four unit cases passed. Screens in ignored .relay-cache/hall-test. PowerShell chooser parsed, interactive selection deferred.

28 Dec • 111 tests passed including first-deadline equivalence to 1 ms stepping and sinusoidal power balance. Build, typecheck, lint and npm run test:exam passed. Chrome checked four widths from 320–1366, phase changes, fault and latch behavior, 3D view, charts, recording intake, denied API, traversal, writes and service worker. First looped PP63 fixture 4,503 samples, 304.9 s processing, sampled Node peak 147.8 MiB. Tail timestamp mismatch requires a constant-timebase fixture.

29 Dec • npm.cmd run test:exam -- --duration recorded-1798410446286.relay.json passed at bb874bc with the existing exact public 900 s PP63 loop, 4,500 samples, 277.2 s processing, seek to 899.8 s and last event. Ten focused checks passed with TSX_DISABLE_CACHE=1. After the perimeter change, npm.cmd run build, test:exam, test:home, typecheck and lint passed. Reviewed Chrome 320, 390, 768 and 1366 pixel renders in .relay-cache/exam-check. No real camera or notification. npm.cmd test passed all 111 tests. python -B scripts/cctv_gpu.py run-1798409279222 independently rejected the earlier endurance report with Stream stalled outside planned outage.

29 Dec • Four preview tests and 21 Python report tests passed. CPU stress with a forced 200 ms minimum real inference round trip returned 200 aligned previews in 45.033 s, 74 tentative observations and all 199 phone uploads. Peak combined process working set 1,729 MiB. No hardware or real dispatch.

29 Dec • npm.cmd run typecheck and lint, npm.cmd test 113/113, test:home, test:qr -- --wifi, test:phone-ui and node --import tsx scripts/managed-phone-check.ts passed. Word PDF render reviewed, four report and two research pages, six plus three footnotes. Accelerated test:rehearsal took 5862 ms after analysis.

29 Dec • npm.cmd run test:rehearsal -- --timed passed all ten slots over 600010 ms. Earlier CPU charts. Evidence in evidence/entry/exam-rehearsal.json.

29 Dec • Build, 900 s test:exam, test:home, test:hall, test:gate, test:watch, test:rtsp -- --browser --bundled --night (50 aligned, 24 hints), worker-recovery-check.ts and monitor-layout.ts passed. Monitor p50/p95 6.9/7.1 ms locally. python scripts/academic-audit.py --viva passed with 4 PowerPoint tables, 9 notes and both Word documents. Native PowerPoint opened 9 slides and exported 9 PNGs for inspection.

29 Dec • Smoke projection and server parity 2/2, npm.cmd test 115/115, typecheck, lint, build, test:exam -- --duration recorded-1798410446286.relay.json and test:home passed. Checked 320, 390, 768 and 1366 px renders. Prior updated-chart rehearsal 600016 ms, new interactive accelerated 13063 ms. Both use isolated inputs.

29 Dec • Test-CCTV-GPU.cmd run-1798524352767 rejected at 1812724 ms, entrance lost once instead of zero times. 10676 plus 10591 DirectML M checks, 177 sample pairs, 1688 MiB peak. At 780615 ms two frozen channels, at 1054159 a mismatched serial and a 734 ms sample, at 1418741 one 539 ms sample. python scripts/preview-diagnostics-test.py 4/4. See evidence/entry/preview-interruptions.csv.

29 Dec evening • Recovered npm.cmd run test:phone -- --tracks --personpath using dml:0, pinned model directory and RELAY_REQUIRE_M=1. Controlled translation 91 wide/0 base and one incident. PP169 198 wide/0 base, 70 hints, PP63 two events. Interactive test:rehearsal -- --timed passed 10/10 over 600007 ms. Guide boundaries and local links verified. python scripts/academic-audit.py --viva passed, including native Office tables and sourced notes. Preview tests 4/4.

29 Dec 22:27 IST • Test-CCTV-GPU.cmd offline on RTX 4050 adapter 0 passed, run-1798561452941. python scripts/cctv_gpu.py run-1798561452941 confirmed 21701 DirectML + M checks, zero CPU fallback. 1800.076 s, 177 sample pairs, 353/353 outside the planned loss aligned within 277 ms, longest progress interval 10269 ms. Planned interruption detected 5127 ms after shutdown, recovery 6689 ms after restart, 207 linked entries per looped channel. 1596 MiB sampled peak. Diagnostic reader returned zero rows. npm.cmd run typecheck, lint, npm.cmd test (115/115, no skips), build, python scripts/cctv-report-test.py 21/21, preview-diagnostics-test.py 4/4 and academic-audit.py --viva passed. See evidence/entry/preview-endurance.md and preview-interruptions.md.

29 Dec 22:48 • python scripts/cctv-report-test.py 24/24 including isolated-as-concurrent, missing counters, stalled encoder and inadequate load rejections. 90 s baseline run-1798564200648 validated 1217 DirectML M checks under 2.877 average competing encoder cores. No claim that the previous host stall was reproduced.

29 Dec • python scripts/academic-audit.py --viva passed the new checks for 30 answers and comparison values, report and paper tables, nine notes in Word, timed cue deadlines, four editable slide tables and all nine sourced speaker notes. The first text audit caught three imperative prompts, now phrased as questions.

29 Dec • .\Test-CCTV-GPU.cmd -Concurrent and python scripts/cctv_gpu.py run-1798564383900 --concurrent passed. 1800.248 s, 21,728 DirectML + M checks, 355/355 eligible aligned samples, maximum ages 303/285 ms, 5.714 s recovery, x264 averaged 3.38 CPU cores. python scripts/preview-diagnostics.py run-1798564383900 emitted no flagged rows. See evidence/entry/concurrent-rc.md. 25 report tests and 4 diagnostics checks pass. npm.cmd run typecheck, lint, test (117/117, none skipped) and build passed.

29 Dec • Browser QR profiles after decode through approval 5047 ms iPhone and 3372 ms Android. A new post-revocation assertion first detected the unused video element, then passed after permission gating. test:phone-ui confirmed revocation stops active capture. test:home, test:qr -- --wifi, managed-phone-check, test:exam at 900 s, test:rehearsal (10 accelerated cues in 5824 ms), monitor-layout passed. Headless Chrome frame intervals p50/p95 8.0/8.1 ms. Device results are pending.

29 Dec • Local RC1 archive verification and extraction passed per evidence/entry/academic-rc.md. Windows isolated suite 82.999 s. First extraction check flagged an unrelated parent module folder. Rechecked the archive with explicit module resolution and every file hash. Portable PP63 matched 75 observations byte for byte, four replay crossings. Extracted launcher at 900 s passed. test:browser and test:rtsp -- --browser --bundled --night passed, night 50 aligned samples in 10.903 s.

29 Dec • node --import tsx scripts/cpu-load.ts passed native with 239 aligned RTSP observations in 45.069 s, 105.69 sampled CPU-seconds over 98.631 s, peak 1890 MiB. With --slow-worker and 200 ms injected minimum, 185 in 45.119 s, 96.36 CPU-seconds over 97.472 s, peak 1841 MiB. Each passed 199 night uploads, 4 PP63 entry events, encrypted evidence, PIN and revoke checks. Final npm.cmd run typecheck, lint, test (117 pass, 0 skip) and python scripts/academic-audit.py --viva passed. Recomputed SHA-256 matched RC1. Reviewed links and verified remote 98644e6 with main and v1.14 intact.

30 Dec • Reproduced an invalid negative RMS clearing an overcurrent latch through a direct function call. Rejected it before reset. node --import tsx --test tests/electrical-lab.test.ts passed 7 tests including 500 mathematical grid cases and 1 ms comparisons. The extended test:exam checked three 100 ms steps and the 40 Hz sweep. The isolated RC1 launcher also passed with browser routes restricted to the local lab before the changes.

30 Dec • Final typecheck, lint and build passed. 120/120 tests passed, zero skips. monitor-layout headless frame p50/p95 6.9/7.1 ms. test:home passed with a test-only SOS callback from Lab. QR automatic profiles 7.168/4.848 s after decode. test:rtsp -- --browser --bundled verified isolated discovery through encrypted save in 3.943 s. test:phone-ui passed in isolation after a 12 s timeout at Confirm arm under competing work. Windows fresh, repeat, busy port, restore, automatic startup and close passed in 123.240 s total. These measurements exclude physical pairing.

30 Dec • python scripts/academic-audit.py --viva passed tables, footnotes, notes, 30 answers and ten continuous slots totaling 600 s with three speakers. test:rehearsal 6329 ms accelerated. EXE SHA-256 e078bb1737125997189adf6fd949557d30286a440b01b038041c674292b74590. Isolated RC2 test:exam with outbound browser routes blocked and 900-second repeated fixture passed. test:hall resolved local modules and produced identical 75 samples. RC3 checked 174 files and internal links after extraction. Independent digest comparison verified all runtime bytes match RC2. ZIP 510478742 bytes, d879b75cfeacefd8b92956ac0ba160a49db36444ae7cd17a63e73fe01fed5b01. RC1 unchanged.

1 Jan 2027 • RC3 phone-browser.ts reproduced the cached HTML marker after reload. Built apps/web/home via Vite. tsx scripts/phone-browser.ts --browser and tsx scripts/home-check.ts passed with retained approval, generated preview, revocation and offline lab reload. Owner screenshot confirmed iPhone 16 Video ready while Disarmed. No physical alarm result.

1 Jan 2027 • 6/6 watch tests passed. Phone-browser initially lost Confirm arm under variable analysis timing. After readiness handling, both Chrome profiles passed local playback, sampled toggle, mirrored preview, whole-frame arm, loss, recovery, disarm and revocation. tsx scripts/phone-check.ts passed real ONNX, all four separate generated corner events over HTTPS, static checks, PIN disarm, owner-only local video optimization, one translated entry, item, visitor and window.

1 Jan 2027 • Final update passed typecheck, lint, production web and PWA builds, 122/122 via tsx --test --test-concurrency=1 tests/*.test.ts, home-check.ts, qr-check.ts --wifi, phone-browser.ts --browser and phone-check.ts. node scripts/windows/build.mjs and verify.mjs with --phone --academic --full-frame passed both browsers, automatic startup mode, private storage, release and shutdown in 82.472 s for verification. Installed SHA-256 88ce1276173d2ce6067aa2b7294a62b0632c319b8384818ec91936a70fe2e0e3. Live check verified current TLS HTML and camera bundle, approval count and sign-in path without reading pixels. No physical restart of Windows.

1 Jan 2027 • Local sequential tsx --test --test-concurrency=1 tests/*.test.ts passed 127/127, including five new recorded-rule tests. Initial clip-check passed synthetic MP4, invalid file, area and entrance controls, acknowledgment, cancellation and authorized AI. PP63 repeated research replay returned 75 successful samples and two leftward confirmations (1.8 and 5.6 s). No new accuracy claim or personal footage.

1 Jan 2027 • Final npm.cmd run build, typecheck, lint, test:clip, test:exam, test:home, test:hall, test:phone-ui and test:qr -- --wifi passed. Offline option test checks the native disabled property after the browser matcher misread a disabled option. Confirmed stale, malformed, unauthenticated, family-on-PWA, active watch and revoked requests rejected. Before deliberately arming the isolated test fixture its event list remained empty and its watch disarmed. Previous offline scoring fixture passed 75 CPU frames and four entries with its own settings. Browser profiles and generated video only. No actual biometric, audible output or hardware claim. Windows node scripts/windows/build.mjs then verify.mjs with --phone --academic --cctv-review passed Chrome, Edge, busy port, automatic startup fixture, pairing, camera and saved replay in 95.379 s. Installed EXE SHA256 df486d63e811536fe987f46d238d7c75b463c6f1434a55067bb2471a7b4fe2b8 verified. Live installation checks read only launcher status, shortcut, existing Run value, trusted served bundles and grant count.
