# Development record • 27 Dec 2026 IST

## Permanent academic priority • 28 December 2026 • essential work due before 8 January 2027

Relay Home is a final-year Electrical Engineering project. Optimize for an impressive, reliable, defensible college guide, supervisor and external examiner demonstration. Keep engineering correctness, safety, security, accessibility, privacy, one-click launch, headless Windows processing, native Android and the shared mobile-first PWA. This supersedes conflicting priorities. Retain the following order across sessions.

1. Premium cinematic UI per DESIGN_SYSTEM.md.
2. Reliable residential intrusion detection. Prepare for about 15 minutes of authorized hall footage expected 29 December. Evaluate locally, keep media and private results out of Git, and wait for the actual recording before reporting residential performance.
3. Simple secure QR pairing and CCTV onboarding.
4. Demonstrable emergency alerts and incident evidence with honest delivery state.
5. Electrical waveforms, protection logic, fault simulation and power monitoring.
6. A polished ten-minute demonstration with at least five meaningful engineering scenarios.
7. Interactive explanations of AI decisions, threat assessment and emergency response.
8. Measured experiments and comparison graphs with limitations and reproducible evidence.
9. Professional academic report, research paper, PowerPoint, architecture diagrams and comprehensive viva preparation.
10. Reliable offline recorded residential backup. Label live, recorded and simulated sources explicitly. Never fabricate results, fake functionality or conceal limitations.

Deprioritize commercial scale, every camera brand, extreme crowds, repeated detector comparisons with diminishing returns and enterprise extras. Reuse completed work. Maintain frequent local checkpoints and persistent memory. Physical pairing remains deferred.

Read [HANDOFF.md](HANDOFF.md) for the active checkpoint and [TEST_RESULTS.md](TEST_RESULTS.md) for proof. All work below is local on feature/relay-final. The project started this phase from public 1.14 at 8f76e06. The [historical handoff](evidence/entry/handoff-v1.14.md) preserves earlier milestones, decisions and academic work.

| Checkpoint | Completed work |
| --- | --- |
| 5a2b98e | Confirmed baseline, created missing progress record, restored strict Windows ONNX and Android type checks, checked loopback H.264 decoding. |
| ca2c08a | Normalized tracker, directional policy, versioned observations, separate Mongo incidents, explicit recovery and Android TLS event IDs. Recorded the permanent mobile-first Windows hub architecture and cross-session memory requirements. |
| cf7e5a6 | Added authenticated, headless RTSP input with backoff, ephemeral credentials, shared preview and CPU inference. Verified real static inference, one fault and reconnection. Built native Android debug APK. |
| d12d1bf | Responsive network camera setup and gate editor, keyboard and pointer manipulation, background continuity, labelled synthetic incident and PIN disarm. |
| 3472043 | Shared gate logic for webcam, selected recorder tile, dedicated viewer and background capture. Directional policy keeps presence quiet. Automated synthetic foreground and tray checks, candidate build and setup guide. |
| 4f152a9 | Corrected the timer left active by the package verification path. Rebuilt the isolated one-click candidate. Preserved the complete old handover in evidence/entry. |
| 83f1b6b | Response states, configurable visibility correlation, Mongo acknowledgement, evidence references and bounded ntfy retries. |
| 1d1d5ed | Scoped browser service, optional HTTPS, SOS control, revocation and laptop power history. |
| a267bd0 | Shared mobile-first homeowner PWA, offline shell, Activity, Hub, gate and sampled protection lab. |
| 550a47f | Native Android event receipts with Windows TLS integration and debug APK. |
| ee14fe3 | One-click candidate, separate homeowner RTSP browser, startup, rollback guide and isolated browser evidence. |

Physical pairing remains deferred. See [hardware checks](KNOWN_ISSUES.md).

## Session 3 software and academic evidence

- cf8f1f7 measured 120 scripted scenes across three policies, froze [raw data and results](evidence/entry/synthetic-policy.md) and added two repeatability and scoring tests.
- 97b89cd added camera and incident guidance, a disarm guard, keyboard and narrow layout checks and separate preview packaging.
- Verified preview restart, recovered state, browser-independent video and automatic tray startup. Added [examiner walkthrough and diagrams](evidence/entry/examiner.md). The Preview was retained as a rollback candidate.

Session 3 resumed at a01e5a8. Froze independent synthetic group replay before tracker edits. Next • Implement bounded person NMS, global association and track scale continuity in scripts/windows/models.ts and packages/core/src/gate.ts. Compare after code freeze.

Implemented shared multi-person association, a bounded 12-body detector and continuous-time confirmation. Next • Freeze implementation before comparing scripts/tracking-study.ts to 31da005. Check .relay-cache/s3track-*.log.

Tracking results frozen. Added laptop-approved PWA QR sessions with per-device management and an optional Tailscale HTTPS path. Next • Finish local-only WS-Discovery in scripts/windows/recorder.ts, wire rtsp.ts and NetworkWatch.tsx, verify discovery, preview and deletion with loopback and Windows DPAPI.

Added guided Windows camera setup with a recorder channel picker, protected single-camera save and the existing manual input under Advanced. Next • Finish PWA secondary routes and check final builds. Preserve older builds. Generate versioned academic drafts with frozen counts.

Completed secondary PWA Hub device and install settings, sound choice, desktop sidebar and interactive practice using existing Plan. Verified Session 3 Windows build. Next • Complete versioned editable deck and documentation, archive the verified build for easy access. Draft Word and PDF outputs in deliverables/session-3 passed six-page visual review.

8eafab3 followed by reviewed academic exports, current examiner evidence and a Windows storage retention check. No public changes. Next • Run python scripts/session3-archive.py and verify exact ZIP membership, CRC and SHA-256. Finalize release checklist and handoff.

## Session 3 local handover

8eafab3 is the application checkpoint. 0de00ba provides verified exports and archive tooling. The 25-entry ZIP passed membership, CRC and per-file hash verification. All changes are local. Follow the current HANDOFF.md for physical acceptance. Earlier Next entries above record the order of completed milestones.

WiFi edition now embeds the SHA-checked shared FFmpeg runtime, while preserving older releases. Next • Implement scripts/windows/lan.ts opt-in local Wi-Fi HTTPS and BrowserAccess onboarding. Verify portable launch later.

Home Wi-Fi QR works on isolated loopback without an overlay. Explicit enable, offline certificate, signed IP, Windows-protected restore, QR-only access for Wi-Fi and removal. Next • Harden startup and switching, run packaged launch with PATH stripped, finish tests and WiFi ZIP.

After 1c69a5a • preserved in-progress scanner, delayed Wi-Fi restore, packaged HTTPS self-check, switching from optional overlay. All nine project documents and working diff reviewed after resume. Next • Fix laptop hover contrast in security.css, add targeted assertion and correct jsQR runtime notice. Finish recorder/tray tests and package a fresh WiFi ZIP.

Fixed pairing button hover contrast and keyboard focus. Added retry coverage for a busy HTTPS port. Updated the WiFi homeowner guide, release notes and allowlist ZIP checks. Next • Confirm final --lan build and executable checks in .relay-cache/ship-package.log and ship-check.log, verify archive and record SHA-256.

## WiFi release • 27 Dec 2026

9a1ab62 bundled the decoder. 1c69a5a added LAN QR approval. bc84cfd completed standalone scanning and delayed startup. a34a98e fixed contrast, validated reconnection and documented the WiFi package. The 26-entry [local ZIP](deliverables/RelayHome-WiFi.zip) and all 495 extracted app files passed verification. Use the [current guide](deliverables/wifi/START-HERE.md). Physical acceptance is the next open milestone. No user pairing, GitHub push or public release.

Added authenticated phone pixel upload to the existing Windows vision and camera pipeline. Device-bound stream, one camera, five watch options, optional family and evidence settings, shared incident and PIN logic. Next • Build phone publishing controls in apps/web/home, check both Chrome profiles and desktop viewing, package separately with --phone.

Home PWA now offers front/rear capture and approved live viewing, movable watch areas, entrance line, door and window monitoring, valuables, motion, profiles, optional family/replay and encrypted incident photos. Windows recognizes the new armed input. Next • Wire automatic phone preview in the laptop setup window before arming. Check stale-frame and disconnect behavior, browser smoke, full suite, one-click --phone package and archive.

Added pre-arm video in the Windows security home, dedicated --phone build and archive flags, a current homeowner guide and six firmware-independent phone-frame tests. Next • Run final suite with the six new tests, check blocked camera permission and revocation during sharing, finish pcam regression, then python scripts/session3-archive.py Phone.

Camera permission denial and revocation during active PWA capture now covered, including 320 px guidance and MediaStreamTrack release. Verified final package contents against the extracted Windows runtime. Next • Complete the remaining pcam regression logs and final npm.cmd run test:phone, export and verify python scripts/session3-archive.py Phone.

27 Dec 2026 • From 1241af6 through 4fb1715, 41af065, 51a601b and 830bc0d. Released deliverables/RelayHome-Phone.zip locally with 26 verified entries, guide and optional unchanged APK. Earlier WiFi archive retained. Next owner-assisted step is physical camera acceptance per HANDOFF.md.

27 Dec • Resumed at 71e3563. Verified existing phone and tracker checks, located eight independent recorded scenes, prepared pinned development-only footage and annotation import. The first CPU run completed 1069 samples. No production paths changed.

dcc1477 • Added a separately tested reference and comparison harness. Rejected a centre crop after development-only inference. Reproduced a curved path around a finite gate endpoint being counted and an actual curved crossing missed. Next correct the geometry before evaluation.

4ab069f followed by corrected gate endpoint transitions and interruption handling. Tests now cover mirrored curved crossings, line contact, bypass, rapid reversals and empty feed boundaries. The 144 earlier study rows are unchanged.

8f8fdbd • Recorded 930 evaluation samples from 4646 frames after freezing the method. Verified independent event counts and all three study file hashes. Typecheck, lint, 78 tests, browser, gate, bundled recorder and one-click Windows checks passed. Next seal the separate Phone-Tracking archive.

02d0494 • Sealed [Phone Tracking ZIP](deliverables/RelayHome-Phone-Tracking.zip). Confirmed archived EXE equals the executable under test and all 495 extracted runtime files equal the payload. Previous APK unchanged. No outstanding local build processes. Next owner-approved trial is physical phone onboarding and a supervised entry check.

01e1613 • Reconciled handoff and branch, preserved old release. Added 24 pinned public inputs, raw candidate extraction and a fresh timing comparison. New four-scene development baseline scored. Next implement conservative overlap recovery and isolated RTSP integration tests.

b94bd3b • Development candidate 10/11 matches, zero extras, 3/4 close vs 8/11, one extra, 2/4 close before. Worker, foreground, tray, Wi-Fi and RTSP all use the bounded support path. Next run held-out footage and full regression while building the MediaMTX suite.

9bc8c35 first attempt preserved in crowd-first-attempt.csv. Added independent fallback and regression test. Corrected candidate archived evaluation 14/17 vs 13/17 with no extra alerts. Preparing cross-location study. MediaMTX smoke passed and five-minute soak running.

ffccdf4 • Completed independent Grenoble validation and per-direction regression audit. 22 of 717 samples had any ≥.50 detection, compared with 627 containing at least one manual annotation. Only 1 of 11 crossings matched. First 300 s test highlighted a reporting issue with the last-30 event window. Fixed using periodic collection. Rerun pending in soak3.log.

27 Dec • Added Test-CCTV.cmd and npm CCTV entry, dual-codec concurrent replay, delay and restart, remote preview, night and presence checks, accelerated watch policy tests and reports. See evidence/entry/cctv-suite.md. One-click release validation passed. Archive pending.

27 Dec • Repeated event and frame audits. All historical scene-direction counts retained. See evidence/entry/crowd-study.md and crowd-boxes.csv for the diagnosis of missed groups. No changes after opening the holdout.

27 Dec • Second Test-CCTV.cmd -Offline repeat passed in 300.02 s. Started extended local 1800 s run. Pinned six new Grenoble clips for a fixed detector comparison before scoring.

27 Dec • Reconciled the nine root documents and Git history at 0b98ab9. Replaced stalled WMI sampling during the 1800 s trial. Added timed freshness and analysis progress checks to the report, plus seven regression tests. Extended trial restarted.

27 Dec • Pinned the external Hannover image study with four evenly spaced frames from each of ten sequences. Six additional Grenoble clips have an unlabelled final decoded frame. Exclude just that last sample when present at 5 Hz and check the exact decoded count.

27 Dec • 31 recordings with 7262 samples per model plus an independent 40-frame Hannover check. Tiny regressed on three previously successful scene/direction pairs. Keep Nano and publish only reviewed code and counts on feature/relay-final at owner request. See evidence/entry/detector-study.md.

27 Dec • Pushed and verified 07ec606 on feature/relay-final only. Added sampling sensitivity analysis with five fixed start offsets and a matching hash on repeat. See evidence/entry/cctv-suite.md.

27 Dec • 19d132c followed by completed 1800.16 s concurrent test. Full report at evidence/entry/cctv-endurance.md. All 344 replay intrusions linked to incidents. .relay-cache/crowd/endurance2.log exited zero. Fixture stopped. Next seal and upload the source checkpoint only.

27 Dec • 35ceafa followed by sealed local RelayHome-Phone-Tracking-Crowd.zip, checked executable equality, unchanged Android APK, guide and independent SHA-256. Remote target feature/relay-final only. Next steps in HANDOFF.md.

## Mandatory review milestones • 27 Dec 2026 • carry forward across sessions

1. Improve cross-environment detection, especially Grenoble, distant or small subjects, occlusions and close groups. Keep prior passing scenarios. Report misses, false positives, precision and recall by scene and direction, with untouched evaluation footage and separate low-light coverage. Do not tune on published results.
2. Evaluate stronger compatible pretrained detectors and measure real RTX 4050 acceleration with CPU fallback. Require regression evidence before replacing a detector.
3. Simplify secure QR pairing and minimize manual certificate installation. Retain trusted transport, explicit laptop approval, short-lived single-use invitations, persistent grants and revocation. Document platform limits.
4. Complete automated endurance and recovery checks for application crashes, network interruptions and Windows restarts. Preserve PIN, monitoring state safety and honest notification status. Physical CCTV and phone pairing are deferred.
5. Preserve the mobile-first Phantom-inspired shared PWA, headless local Windows AI, native Android, one-click startup and electrical protection module. Avoid unnecessary repackaging, repeated document generation or cosmetic work while these weaknesses remain.

Work independently on feature/relay-final. Update all eight memory files after each meaningful milestone, checkpoint locally and push reviewed progress to this branch only. Exclude credentials, private data, temporary files and large generated binaries. Keep main and releases intact. These requirements supersede earlier local-only publication notes. Keep unresolved items open across sessions.

Review • Identified adapter 0 via DXGI, measured a real NVIDIA process with YOLOX-S. Eight fresh CAVIAR clips prepared. Two-model agreement rule and original scoring protocol frozen before scoring.

Review • Added bounded Windows hub supervision and verified recovery with a dedicated temporary runtime and real database, without rebuilding the release. 3/3 DirectML fallback and supplemental gate tests passed. Next secure QR reconnect.

QR recovery implemented. Real TLS loopback plus iPhone and Android browser profiles passed recovery. Trusted-domain and existing private network options documented. First trust on consumer phones remains open.

Scored 9,205 samples across 39 recordings. M retained 75 matched references, added 19, reduced extras from three to two. Eight unseen clips now frozen for regression. New Grenoble 7/12, close Grenoble 0/2.

Verified the interrupted checkpoint from its saved report. DirectML Nano replay passed 2,239 checks over four channels. No live inputs or external messages.

Network and PWA line-crossing integration complete in source. CPU and GPU phone replay passed. Two Grenoble replays delivered linked events. Rechecked 39-clip CSVs byte for byte after detector-switch handling. GPU night preview stress retry in progress.

Fresh-process sign-in regression passed after two abnormal exits and one normal quit. No OS reboot or owner settings changed.

bcb06f8 fixed premature shutdown and selection of the wrong report folder. Replayed both suites together with 1,602 replies, 17 linked intrusion events and zero missing analyses. Review evidence stored without footage or local paths.

27 Dec • New MOT17-04 and 09 comparison pre-registered before inference. Validated label counts and exclusion of duplicate MOT16/17 variants. MOT17-02 excluded before analysis.

Frozen night study consumed both new sequences. Scored 263 frames and independently recounted 12 direction-method rows. Rejected tiled detector for crossing regressions, kept CPU Nano and optional M as before.

Reproduced an incorrect entry when two distant stationary people replace each other. New synthetic case passed with the proposed association bound. MOT20-01 and 03 frozen.

Scored MOT20-01 and 03, independently verified 172 pairs. No changes to installed detection behavior. Detection at capacity or paused can mislead homeowners, so address this next.

27 Dec • Implemented and verified crowded view and unavailable analysis messaging for PWA and NetworkWatch. Above-video warning is visible at 390 px and desktop. Camera alert and power behavior unchanged. Source only, previous installers unchanged.

28 Dec 2026 • Added repeatable offline GPU endurance profile and eight audit controls. Explicit equivalent run already underway, see HANDOFF.

28 Dec • Fixed managed HTTPS becoming stale after first bind. Verified certificate rollover, stop on mismatch and same-origin reconnect with an existing device grant.

28 Dec • Froze an occlusion and night benchmark before inference. Verified publisher test labels on all four pinned clips.

28 Dec • Added exact frame selection and independent PersonPath recount. Confirmed original night and motion event CSV contents unchanged. Await the real GPU run.

28 Dec • Reproduced repeated process termination leaving the third request without a backend. Fixed with scoped CPU recovery. Real person detection resumed in two fresh forks.

28 Dec • GPU half-hour passed. Both workers seen on RTX 4050. 413 linked replay entries and all 20,947 checks on the required backend. Report in evidence/entry/gpu-soak.md.

28 Dec • PersonPath22 study complete. Implemented Full height and verified the selected paths over 188 comparisons. Recorded HTTPS test generated four entry events. Post-change virtual camera and browser checks passed. No new installer.

28 Dec • Reproduced 188 comparisons from 1219d94. Froze distinct night and close-group recordings with 477 test frames.

28 Dec • Implemented and froze the continuation logic and independent scorer before testing three new clips. Integration depends on acceptance.

28 Dec • Recorded the permanent design system alongside ongoing night evaluation. Implement shared monitoring and check real renders next.

28 Dec • Implemented camera preview continuation and verified real night frames through the phone HTTPS route. Display results in evidence/entry/night-tracks.md. Shared PWA refinement and 30-minute strict GPU replay in progress.

28 Dec • Applied DESIGN_SYSTEM.md to the shared PWA and refined live monitoring, offline onboarding, security controls and sheets. Verified recorded markers and uncluttered clear footage. Physical phone use deferred.

28 Dec • Recounted all 200 deployed directional timelines and 12 display rows exactly. Added an unarmed night RTSP → ONNX → browser test and explicit per-model phone replay counters. Tested interruption, QR and worker recovery. Concurrent overload and passing isolated results recorded separately.

28 Dec • Pushed reviewed source through be37889 to feature/relay-final. Final browser, theft watch, responsive monitoring, 30-minute GPU run and HTTPS CPU/M checks passed. See evidence/entry/night-tracks.md, night-tracks-soak.md and the current HANDOFF.md. Main and release tags preserved.

28 Dec • Resumed e3e468b. Reproduced the stale preview problem with a controlled delay. Earlier natural concurrent checks only overlapped briefly. Strict phone replay still passed.

Pinned four unmeasured PersonPath22 recordings at 408 labelled grid samples, with two night streets, one dusk square and a dim interior. One-thread comparison in progress.

28 Dec • Both concurrent checks passed on the one-thread pipeline. Native sampled CPU seconds down about 19% in one run. Worker response delay pressure no longer starves the preview within the tested budget.

28 Dec • Evidence in evidence/entry/low-light.md. Bounded second view passed the frozen gate and is connected to the M preview only. Concurrent CPU checks passed with binary frames and a one-thread CPU profile.

28 Dec • Built the offline recording intake, independent labeling, gate placement, overlays, playback, event seeking and scoring in the existing Lab. Reviewed mobile, tablet and desktop. Next check long input and address the RTSP scheduling gap.

28 Dec • First GitHub push verified through 5ecca64. Reused Lab for offline exam launch, sag, swell, overload, independent timers, power triangle and three selectable experimental comparisons. One 900.2 s stream-copy fixture decoded to 900.6 s because the final frame timestamp exceeded container duration. Re-encoding the public timing fixture to exactly 900 seconds. Never relax timing checks.

29 Dec • Reconciled bb874bc, confirmed the full 900 s recording workflow and added the four interactive 3D exercises, backwards comparison, time-stamped evidence and [examiner route](deliverables/report/examiner-10-min.md). Retained the room quiz. Pending camera scheduling work remains separate.

29 Dec • Reconciled pending camera candidate and ran both CPU profiles. Added report validation, then queued a final native CPU pass before the GPU soak. Leave the previous failed run intact.

29 Dec • Created deliverables/academic-29 report and research draft from frozen data in editable and PDF formats. Repaired a references-only page, verified six rendered Word pages, added the ten-cue rehearsal and waited for dialog opacity before the incident screenshot.

29 Dec • Added latest versus previous CPU and delayed results and a Night crossing view, plus reproducible academic slide source and table audit. Viewed all nine slides in the renderer and Microsoft PowerPoint. Saved local deliverables/academic-29/Relay-Home-viva.pptx. Physical pairing deferred.

29 Dec • Implemented the interactive 05:00 cue. Restore 56 replays the warning and original receipts. Try 44 prevents the warning. Missing reports uncertainty. Revised guide and timed automation. No changes to live policies or dispatch.

29 Dec • The overlapping GPU session ended after 1800.030 s with a failure on unplanned entrance loss. Recorded counters for two rejected runs and implemented a read-only diagnostic with four unit tests. No owner media used.

29 Dec evening • Resumed df0d77f. Recovered strict M upload and interactive examiner completion from local logs. Published only numeric rehearsal data with the guide and a blank protocol. Checked academic links and native tables. Started isolated RTX run-1798561452941 without competing builds or inference.

29 Dec 22:27 IST • Completed the pending arrival-based RTSP preview change and exact-frame validity checks. Test-CCTV-GPU.cmd run-1798561452941 passed the full isolated loop and controls. Reviewed sanitized counters and linked both outcomes from deliverables/academic-29. Academic rehearsal and worksheet checkpoint bc1ce7b. No regeneration of the approved presentations, installers or APKs.

29 Dec 22:48 • Added and checked the GPU concurrent profile. 90 s pre-change control run-1798564200648 met strict criteria for the shorter duration. Full 1800 s test run-1798564383900 in progress. Academic candidate will be staged separately.

29 Dec • Added 30 worked viva answers, testable numerical references, extracted startup and troubleshooting instructions and clarified the offline ten-minute guide. Reviewed the existing report, paper and deck against source evidence. Candidate assembly pending.

29 Dec 23:15 • Concurrent run-1798564383900 passed. Fixed a near-expiry preview selection case with two regression tests. The earlier failure evidence stays published. Started browser and offline acceptance.

29 Dec 23:19 • Guided pairing, expiration feedback, mobile help, permission-scoped phone capture and refined electrical waveforms complete. Confirmed generated scanner, reconnect, revocation, offline lab and ten-cue examiner flow. Academic hub built separately under .relay-cache/academic-rc.

29 Dec 23:23 • RC1 packed, 168 files verified. Chrome/Edge startup and persistence, automatic tray invocation, offline launcher, portable recorded analysis, original browser case and bundled night RTSP passed. Added current README entry and evidence/entry/academic-rc.md. Earlier installers and releases unchanged.

29 Dec 23:27 IST • Verified GitHub feature/relay-final at 98644e6 after a clean secret and object scan. No main or v1.14 change. Final root suite 117/117. Native and delayed CPU overlapping camera tests passed alongside completed GPU, examiner and release acceptance. Final handoff follows this code checkpoint.

30 Dec • Verified RC1 hash against rollback 1242982. Reviewed all six pages and nine slides and notes. Corrected fault timing log and added analytical grid and boundary checks. No detector or stress rerun.

30 Dec 17:43 • Fixed mobile editor and setup feedback, connected Lab SOS, native phone and recorder guidance. Verified product flows, permissions, tablet and desktop coverage. Windows academic audit suite passed. Preparing RC2 with the examiner audit and team script.

30 Dec 17:46 IST • Academic audit and independent release preparation complete. 30 viva answers, timed roles and handovers, all six rendered pages and nine slides reviewed. New FINAL_AUDIT.md, TEAM.md, improved viva equality answer and archive checks. RC3 sealed and RC1 rollback SHA-256 reconfirmed. No stress experiments repeated.

1 Jan 2027 • Safari pairing and Video ready confirmed by owner. Reproduced old-shell reload in Chrome, implemented network-first navigation and passed phone UI and home checks.

1 Jan 2027 • Full-frame tile motion, Windows Theft watch unarmed mirror and smoother local phone view implemented. Regression after failed Confirm arm now keeps input and disables submit during a brief analysis gap. Lost feed still cancels. Verify isolated Windows package.

1 Jan 2027 • Installed the verified full-frame hub separately, retained iOS approval and switched existing sign-in target at owner request. Hub started on the laptop with camera off. Added physical checklist in deliverables/phone/FULL-FRAME.md. No replacement of sealed RC3.

1 Jan 2027 • Added single-video test with six selectable modes, adjustable area and gate, people, visitor and optional AI checks. Initial targeted and Chrome regression passes. No residential recording received. Existing iPhone preview confirmed earlier, no inference about its long-run reliability.

1 Jan 2027 • 8c73e76 verified and installed. Desktop shortcut and sign-in now resolve to CCTV Review. Chrome opened, trusted HTTPS served both features and one current iOS grant remained. Old launcher preserved. Physical CCTV and new phone file import pending.
