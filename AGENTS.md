# Relay Home | One continuing task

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

Only one agent works at a time. Every new model inherits the same unfinished project. Do not delegate, spawn additional agents, create competing implementations, assign roles or introduce a coordination service. Use the current working folder and existing branch. MASTER.md preserves the original product and academic schedule.

## Permanent project memory • 27 Dec 2026

Assume no previous chat. Read HANDOFF.md, Relay-Home-Codex.md and all eight memory files before resuming. The latest user decisions in DECISIONS.md and MASTER_PLAN.md supersede conflicting historical notes. Use feature/relay-final and keep checkpoints local. Preserve public 1.14, local APKs, private profiles and evidence. Never publish changes, use a real camera, pair a phone or send alerts without owner authorization.

Update after each meaningful milestone, including an interruption. Keep stable workflow and proof commands here, priorities in MASTER_PLAN.md, interfaces in ARCHITECTURE.md, chronological outcomes in PROGRESS.md, exact restart point in HANDOFF.md, rationale and preferences in DECISIONS.md, commands and measured outcomes in TEST_RESULTS.md and blockers in KNOWN_ISSUES.md. Reconcile every file. Commit reviewed, specific paths frequently. Never stage the whole checkout.

Run npm.cmd run typecheck, npm.cmd run lint, npm.cmd test and npm.cmd run build from root. For tracking alone use node_modules\.bin\tsx.cmd --test tests/gate.test.ts. MongoDB must be available for integration tests. Keep new features in the shared mobile-first responsive app and headless Windows hub. Preserve native Android.

## At the beginning of every session

1. Read HANDOFF.md first, then the relevant requirements in MASTER.md. On first setup read the full master. Follow the user's latest explicit corrections and preserve earlier agreed decisions.
2. Inspect the files listed in the handoff, existing build scripts and any unfinished changes. If Git is available, inspect git status --short, git diff, git diff --cached and the most recent commit if one exists. Check untracked work too. Do not reset, clean, stash, replace or discard existing work. Do not assume the last session committed anything.
3. Run the last relevant quick check if possible. If a session ended abruptly, actual files may be ahead of the notes. Reconcile them, record what survived and verify before repeating work. If the wrong folder or an old copy appears to be open, locate the latest available project before creating a replacement.
4. Resume the exact unfinished step. If already complete, advance to the earliest unmet acceptance check. Do not restart the project, repeat setup unnecessarily, redesign approved UI or change the stack because the model changed. Do not stop after summarizing. Implement and test.

## While working

Keep a single current task. Before a major edit or long command, update HANDOFF.md with its purpose, paths and expected result. Update again after each meaningful change or test, at least every 15 minutes of active work, and before yielding or reaching a usage limit when possible. Use small recoverable increments. A sudden cutoff can prevent a final write, so do not rely on an end-of-session summary.

Keep the current snapshot at the top. Include exact commands, the working directory, what passed or failed, the first useful error, any outstanding process or migration, the next file and function, and a precise completion check. Retain a short dated history. Never store credentials or tokens. Preserve user decisions, reasons for changes and unresolved blockers. Mark a day verified only after its exit check runs. Advance immediately when possible. The schedule sets deadlines, never waiting periods.

## Before a model switch

Save all project changes and HANDOFF.md in this folder. Leave one concrete next action in the snapshot. If the user requests a handoff, stop after saving and report what was verified and what remains. An agent in a different workspace needs the actual updated source tree and handoff. Chat history alone is insufficient. Never promise automatic switching, continuous background execution or perfect recovery of unsaved changes.

## Windows and camera checks

For headless RTSP use .\scripts\rtsp-fixture.ps1 once, then npm.cmd run test:rtsp. Reserve loopback port 18558. Use npm.cmd run build:windows -- --candidate to keep 1.14 untouched. Compile Android locally with .\scripts\build-android.ps1.

Run npm.cmd run build before npm.cmd run test:rtsp -- --browser. Inspect screenshots in .relay-cache/rtsp27. Never commit fixture data or unrelated installers.

npm.cmd run test:gate checks synthetic tracks in the foreground and tray. npm.cmd run test:watch and npm.cmd run test:tray exercise the legacy paths. See evidence/entry/hub-camera.md for channel setup. Reserve --candidate for Session 1. Always specify --session2 when building the Session 2 executable to avoid overwriting 1.14.

Run node_modules\.bin\tsx.cmd --test tests/response.test.ts for the Session 2 decision and delivery table.

Home API tests require OpenSSL on PATH for a temporary loopback certificate. Never use fixture keys for real access.

npm.cmd run build builds both the original web app and the PWA. Run npm.cmd run test:home for temporary loopback HTTPS and isolated Chrome profiles. Screenshots are in .relay-cache/pwa.

Android build defaults to x86_64 and arm64-v8a. Keep debug outputs inside the Gradle build tree. Do not replace release APKs.

Run npm.cmd run build:windows -- --session2 then npm.cmd run test:windows -- --session2. Routine npm.cmd run test:browser writes .relay-cache/browser-check. The explicit --refresh-assets opt-in writes historical screenshots and Android assets. Leave it off during verification.

Run npm.cmd run evaluate:entry to write fresh synthetic trial data under .relay-cache/entry-evaluation. Compare with the frozen CSV in evidence/entry. Never overwrite a prior experiment or use its evaluation set to tune thresholds.

Reserve --preview for the earlier Preview checkpoint. Reserve --session3 for the previous release and keep a verified rollback copy before rebuilding. Never replace a known good Session 2 candidate with unverified source.

Follow [examiner walkthrough](evidence/entry/examiner.md) for fixture evidence and safe demonstration steps. Keep new academic outputs versioned separately from results-v1.json and all legacy exports.

Run .\node_modules\.bin\tsx.cmd scripts/tracking-study.ts. Compare cache output to evidence/entry/tracking-baseline.csv. Do not refresh the baseline.

Run .\node_modules\.bin\tsx.cmd --test tests/group-tracking.test.ts tests/gate.test.ts tests/entry-evaluation.test.ts for matching changes.

Run npm.cmd run test:qr after build. For the WiFi edition use --lan for build:windows and test:windows. Never capture QR codes, names or credentials in artifacts.

Run npm.cmd run test:rtsp -- --browser with the fixture to test recorder discovery and DPAPI recall. The test uses loopback UDP and a temporary HTTP recorder, never the household LAN.

Use .\node_modules\.bin\tsx.cmd scripts/group-inference.ts after the RTSP fixture is available. It runs real CPU inference on a repeated still.

Authoring uses scripts/session3-docs.py with python-docx, Windows Word export and scripts/session3-slides.mjs with the local presentation runtime as in scripts/build-viva.ps1. Render and inspect every page. Run .\node_modules\.bin\tsx.cmd scripts/evidence-check.ts for isolated Windows snapshot retention. python scripts/session3-archive.py NAME creates a new local bundle only.

The verified ZIP is a local ignored artifact. To rebuild after a change use a new suffix, for example python scripts/session3-archive.py Session-3-review2. The packager refuses to replace an archive. Check current output hashes and retain the rollback build.

Reserve --lan for the previous WiFi build. For the Phone Camera build always use --phone. Keep all previous binaries. Prepare the pinned camera tools with python scripts/windows/decoder.py before test:rtsp -- --browser --bundled.

Use npm.cmd run test:qr -- --wifi for the isolated Windows certificate + browser flow. Never install test roots or include them with deliverables.

A standalone pairing test uses generated YUV frames only. No physical camera permissions for automated tests. Use --lan only for the earlier WiFi build.

For the WiFi archive, run python scripts/session3-archive.py WiFi. Use WiFi-review2 or another new WiFi- suffix for subsequent exports. Verify source and payload immediately before export.

For the earlier WiFi release use deliverables/wifi/START-HERE.md. Current setup is deliverables/phone/START-HERE.md. The archived Session 3 documents describe earlier dependencies. Check the .zip.sha256 sidecar before transfer.

For browser phone-source tests prepare the same controlled RTSP image and decoder, then npm.cmd run test:phone. Always use isolated replay storage and synthetic video.

Run npm.cmd run build then npm.cmd run test:phone-ui for generated camera to approved viewer. Check .relay-cache/phone-*.png. Do not use an actual phone without authorization.

Current distribution uses npm.cmd run build:windows -- --phone and npm.cmd run test:windows -- --phone. Never omit --phone or overwrite earlier --lan builds. Run python scripts/session3-archive.py Phone for the initial archive, Phone-review2 for later builds.

For continuing this release, check .relay-cache/pfinal-*.log and pcam-*.log. Keep previous installers and APKs unchanged.

27 Dec 2026 • RelayHome-Phone.zip is sealed. Use a new Phone- suffix for a subsequent archive. The next physical acceptance steps are listed in HANDOFF.md and remain deferred until the owner is ready.

For the offline CAVIAR study, use python scripts/caviar.py development then .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts development. Requires Python 3, FFmpeg on the developer PATH and the existing person model. Keep all raw media and per-frame data in ignored .relay-cache/caviar. Run evaluation only after freezing the method.

Score with .\node_modules\.bin\tsx.cmd scripts/run-caviar.ts development. Use --center on both inference and scoring for the separate exploratory crop. Verify with .\node_modules\.bin\tsx.cmd --test tests/caviar.test.ts.

After gate changes run .\node_modules\.bin\tsx.cmd --test tests/caviar.test.ts tests/group-tracking.test.ts tests/gate.test.ts tests/entry-evaluation.test.ts and compare scripts/tracking-study.ts output to evidence/entry/tracking-session3.csv with normalized line endings.

Use [recorded-video protocol](evidence/entry/caviar-study.md) for reproduction. The development and evaluation tables are frozen at 8f8fdbd. Run python scripts/session3-archive.py Phone-Tracking for the first tracker release. The previous Phone EXE is backed up at .relay-cache/rollback-71e3563.

Keep deliverables/RelayHome-Phone-Tracking.zip sealed. Use a Phone-Tracking- suffix for a subsequent release. Verify that the archived EXE matches the isolated test copy. See .relay-cache/g27-bytes.log.

Crowd verification starts with python scripts/caviar.py crowd-dev, .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts crowd-dev, then .\node_modules\.bin\tsx.cmd scripts/crowd-study.ts crowd-dev. Reserve crowd-test until code freeze. See .relay-cache/crowd.

Run tests/crowd.test.ts alongside the tracking tests. Use scripts/caviar-inference.ts and scripts/run-caviar.ts with development or evaluation and --regression for archived footage without changing the original cache.

Run python scripts/caviar.py crowd-lobby followed by scripts/caviar-inference.ts crowd-lobby and scripts/crowd-study.ts crowd-lobby via local tsx. Keep the raw proposal JSON ignored.

Use python scripts/crowd-audit.py after all 3 split replays and both archived --regression runs. Keep pinned CAVIAR evidence and raw .relay-cache files separate. Never present a timing pair as a physical identity.

27 Dec • Test-CCTV.cmd belongs only in the development tree. Use isolated replay databases and loopback MediaMTX. Only approved public developer endpoints, no private cameras. Preserve separate verdicts for local, remote, labelled, synthetic and physical tests.

27 Dec • Keep crowd-boxes.csv and the three labelled splits frozen. Use fresh scenes for the next detector experiment. Report box overlap separately from crossing times.

27 Dec • Run python scripts/detector-study.py in an ordinary development checkout only. No production model writes. Keep .relay-cache/detector-check out of Git and product packaging.

27 Dec • python scripts/cctv-report-test.py verifies the report writer using saved evidence and deliberate errors. Reproduce prolonged runs with RELAY_CCTV_SECONDS=1800 in the development checkout. Do not present interrupted reports as results.

27 Dec • Optional third-site noncommercial research requires Python 3.10+, Pillow, FFmpeg and the study model cache. python scripts/hannover-check.py fetches bounded ranges and verifies them, then python scripts/hannover-score.py runs both frozen detectors. Never release these images or labels.

27 Dec • Owner authorized this checkpoint and its completion on origin feature/relay-final only. No main, release, tag or force writes. Verify Git refs and scan outbound objects. Exclude private data, raw media, binaries, build trees and unrelated untracked files.

27 Dec • After Test-CCTV.cmd use .\node_modules\.bin\tsx.cmd scripts/cctv-codec-study.ts for a separate 6 Hz source-time comparison. Compare .relay-cache/crowd/cctv-codec.csv to the archived rows. Encoded hashes depend on encoder versions.

27 Dec • Recheck the final 1800 s evidence with python scripts/cctv-report.py run-1798367740941 in this checkout. See evidence/entry/cctv-endurance.md and cctv-endurance.json on fresh clones. Preserve the verified release ZIP.

27 Dec • Sealed RelayHome-Phone-Tracking-Crowd.zip. Use a fresh Phone-Tracking-Crowd- suffix for future archives. GitHub contains only reviewed source, memory and evidence. Keep current local binaries for rollback.

## Mandatory review milestones • 27 Dec 2026 • carry forward across sessions

1. Improve cross-environment detection, especially Grenoble, distant or small subjects, occlusions and close groups. Keep prior passing scenarios. Report misses, false positives, precision and recall by scene and direction, with untouched evaluation footage and separate low-light coverage. Do not tune on published results.
2. Evaluate stronger compatible pretrained detectors and measure real RTX 4050 acceleration with CPU fallback. Require regression evidence before replacing a detector.
3. Simplify secure QR pairing and minimize manual certificate installation. Retain trusted transport, explicit laptop approval, short-lived single-use invitations, persistent grants and revocation. Document platform limits.
4. Complete automated endurance and recovery checks for application crashes, network interruptions and Windows restarts. Preserve PIN, monitoring state safety and honest notification status. Physical CCTV and phone pairing are deferred.
5. Preserve the mobile-first Phantom-inspired shared PWA, headless local Windows AI, native Android, one-click startup and electrical protection module. Avoid unnecessary repackaging, repeated document generation or cosmetic work while these weaknesses remain.

Work independently on feature/relay-final. Update all eight memory files after each meaningful milestone, checkpoint locally and push reviewed progress to this branch only. Exclude credentials, private data, temporary files and large generated binaries. Keep main and releases intact. These requirements supersede earlier local-only publication notes. Keep unresolved items open across sessions.

Review • python scripts/review-adapters.py identifies DirectML index. python scripts/review-inputs.py verifies 8 new clips and two models. Prepare previous 31 caches per detector-study.md before .\node_modules\.bin\tsx.cmd scripts/review-inference.ts 0 on the tested RTX 4050. Require independent GPU process confirmation.

Review • powershell.exe -NoProfile -NonInteractive -File scripts/recovery-check.ps1 compiles Launcher.cs with an isolated test entry and starts its own Node and local MongoDB 8.2 binaries. Never target the installed service or the owner data folder.

Keep QR tests isolated. Run npm.cmd run test:qr -- --wifi and tsx scripts/managed-phone-check.ts after listener changes. Never alter machine trust for tests.

All 39 recordings in evidence/entry/review-study.md are now regression data. Reserve fresh sequences before the next model decision. Recheck every matched timestamp and scene-direction, not just totals.

For DirectML replay set RELAY_CCTV_REQUIRE_DML=1 along with RELAY_PERSON_PROVIDER=dml:0 on the verified adapter. Keep CPU-only checks separate.

Optional directional M requires an absolute RELAY_DIRECTIONAL_MODELS directory with pinned yolox_m.onnx, explicit DirectML selection and isolated tests. Set RELAY_REQUIRE_M=1 to fail tests on fallback. Keep replay and physical evidence separate.

Run scripts/recovery-check.ps1 after changing startup arguments. The second check process uses the temporary fixture from a different working directory. It must never change the real Run key.

Use the exact --run-id passed by scripts/cctv.ps1 for the one-click report. Require the last analysis to settle before final channel totals. Run python scripts/cctv-report-test.py when changing evidence validation.

Night study • python scripts/review-inputs.py --night validates the two pinned MOT17 views without refreshing the 39 previous recordings. Keep raw assets in ignored .relay-cache/night-review. Noncommercial research only.

MOT17-04 and 09 are spent holdouts. Run tsx scripts/night-study.ts --score with cached samples then python scripts/night-audit.py. Test changed timing or capacity with tests/night-study.test.ts.

For the separate association experiment use python scripts/review-inputs.py --motion. Only the two named MOT20 research sequences, configuration and rule in evidence/entry/motion-study.md.

All 43 clips now regression-only. Run scripts/motion-score.ts via tsx then python scripts/night-audit.py --motion. The baseline guard covers 164 pre-existing direction/model timelines.

Coverage regression • npm.cmd run build, npm.cmd run test:home, then npm.cmd run test:phone -- --coverage using the pinned MOT17 cache and default CPU. Browser fixtures use only isolated data. Keep real footage, grants and test screenshots out of Git.

Use Test-CCTV-GPU.cmd with the pinned model and cached fixtures for a strict 30-minute offline run. Check adapter index first. Never run a second replay on occupied ports.

Managed HTTPS • exercise the active-link renewal, invalid key and revocation path with .\node_modules\.bin\tsx.cmd scripts/managed-phone-check.ts as well as npm.cmd run test:qr -- --wifi.

PersonPath22 • scripts/personpath.py --fetch only for the noncommercial research protocol in evidence/entry/personpath.md. No biometric use. Keep media, labels and box caches ignored.

Run the two original night and motion scoring modes after modifying shared study code. Compare both cached event CSVs against evidence/entry. New evaluation requires --personpath on both TypeScript commands.

For worker supervisor changes run .\node_modules\.bin\tsx.cmd scripts/worker-recovery-check.ts after the pinned RTSP fixture setup. It deliberately exits its own test children only.

The 97f9344 GPU endurance run is complete. Evidence in evidence/entry/gpu-soak.md and gpu-soak.json. Rerun the 30-minute suite for material pipeline changes, never count this as overnight.

All 47 scenes now regression-only. See evidence/entry/personpath.md. Preserve all 188 deployed timelines using Nano edge and M original. Verify with tsx scripts/motion-score.ts --personpath and python scripts/personpath-audit.py. Run test:phone -- --coverage --personpath for the isolated upload path.

Night tracking • PP169, 170, 173 reserved for evidence/entry/night-tracks.md. Keep raw observations, tracks and labels in ignored cache. No tuning after measurement.

Night-track run order • tsx scripts/night-study.ts 0 --tracks, tsx scripts/motion-score.ts --tracks, tsx scripts/night-tracks.ts then python scripts/night-tracks-audit.py. Use verified DXGI index.

MANDATORY before any frontend change in every session • read DESIGN_SYSTEM.md in full. Preserve its permanent mobile-first, Phantom-inspired cinematic spatial direction, tokens, conventions and rendered QA. It supersedes conflicting earlier visual preferences. Keep all functional and engineering requirements and update design progress at each UI milestone.

All 50 recordings are now measured. Check 188 deployed timelines via --tracks, and the 12 new directional rows against evidence/entry/night-tracks-events.csv. No tuning on them.

For camera layout changes, run npm.cmd run build, test:home, test:phone-ui, and .\node_modules\.bin\tsx.cmd scripts/monitor-layout.ts after the --tracks study. Inspect .relay-cache/monitor-layout at phone, tablet and desktop widths. Never publish these renders.

Regression checks now compare all 200 live directions and archived track counts directly. Restore the pinned data before running. Run npm.cmd run test:rtsp -- --browser --bundled --night and npm.cmd run test:phone -- --coverage --tracks --personpath sequentially, retaining their full assertions. Check any concurrent stress failures separately.

Use evidence/entry/night-tracks-soak.md as the latest 30-minute comparison. Run the strict M phone command in HANDOFF.md separately from CPU tests. Record any changes in entry counts. Do not conflate temporary marker visibility, alarm accuracy and physical security.

Use tsx scripts/cpu-load.ts with and without --slow-worker, separately from other port 18558 jobs. Measure real outputs, never count delayed injection as native throughput.

Use only the frozen protocol in evidence/entry/low-light.md for PP157, 195, 196, 222. Use tsx scripts/cpu-profile.ts for the isolated inference tradeoff. Avoid further crowd comparisons at the expense of residential evaluation.

Keep rendered frame IDs separate from decodedSeq in performance reports. Re-run overlapping slow and native CPU tests when changing camera or IPC code. No preview pixel persistence.

All 54 recordings through low-light.md are regression-only. Before local hall work read the permanent academic objectives. No residential media or associated per-frame data in Git.

28 Dec • Keep the hall workflow local and unpaired. Obtain consent, mark true inward crossings before reveal, separate exploratory replays and never commit recordings or .relay.json observations. No real dispatch for rehearsals.

Examiner preflight • Use Open-Exam-Lab.cmd from this prepared checkout, the same PWA lab isolated from live services. Keep the physical watch and real recipients outside simulations. Label measurements by source.

29 Dec • Existing offline examiner route is in [the ten-minute guide](deliverables/report/examiner-10-min.md). After changing virtual perimeter actions, verify both test:exam and test:home. Use the shared transitions and decision rules. Do not present virtual contacts as camera measurements.

29 Dec • Owner authorized CPU and GPU stress replay. New GPU logs must include matching preview and analysis serials, reported wait and age ≤500 ms. Run python scripts/cctv-report-test.py before publishing any new result.

29 Dec • Run npm.cmd run test:rehearsal after build with the pinned local PP63 clip. Add -- --timed to follow all ten minutes. Browser actions, archived receipts and measured presenter performance are distinct. See deliverables/academic-29/README.md.

29 Dec • Check publication tables with python scripts/academic-audit.py. Use --viva only on the prepared laptop with the local screenshot deck. See deliverables/academic-29 for the authoring procedure. Never commit test screenshots or the local deck.

29 Dec • Exercise Results → Alert with npm.cmd run test:exam and test:rehearsal. tests/alert-study.test.ts checks each reading and rounded receipt against evidence/rehearsal20. No projected identifiers or live dispatch.

29 Dec • Use python scripts/preview-diagnostics.py run-NUMBER on a completed offline report to explain stalls. Diagnostics never grant a pass. Preserve rejected observations. Run the strict GPU endurance profile without competing builds, UI automation or inference benchmarks and record concurrent limitations separately.

29 Dec evening • Current examiner route and numeric proof are in deliverables/report/examiner-10-min.md and evidence/entry/exam-rehearsal-interactive.json. Use the blank deliverables/academic-29/residential-evaluation.md outside Git before first reveal. No housing results until authorized labels and footage exist.

29 Dec evening • Latest isolated GPU proof and its boundaries are in evidence/entry/preview-endurance.md. Use the separate failure record for concurrent load. Keep 500 ms, exact serial, no unexpected outage and strict DirectML criteria. Avoid another endurance run unless the pipeline changes or a new failure needs investigation.

29 Dec • Owner time-boxed the concurrent investigation. Test-CCTV-GPU.cmd -Concurrent adds a measured four-thread encoder to the original offline profile. Check python scripts/cctv_gpu.py run-NUMBER --concurrent without loosening the original tests. Retain the host-stall limitation and proceed to academic RC, no soak loop. Keep pairing deferred.

29 Dec • Academic candidates keep the local PowerPoint and archived measurements. Check deliverables/academic-29/VIVA.md and paper totals with python scripts/academic-audit.py --viva. Keep the 30 worked questions and timing guide aligned with the actual controls.

29 Dec • The concurrent time box is closed. Verify archived run-1798564383900 via python scripts/cctv-report-test.py. Keep the prior rejected observations. Do not repeat endurance testing without a material change.

29 Dec • QR and offline lab validation includes the disconnected no-media assertion. Never record a QR or active claim in a screenshot. Use npm.cmd run test:qr -- --wifi, test:phone-ui and test:home after changes to camera mounting.

29 Dec • See evidence/entry/academic-rc.md. Always use --phone --academic together for candidate builds and Windows checks. Use python scripts/academic-archive.py RC2 or a new unused number, never replace RC1. Verify isolated extraction with RELAY_EXAM_RELEASE, test:hall and test:exam. Keep release binaries and PowerPoint local.

29 Dec • Academic RC1 is complete. Start with HANDOFF.md and evidence/entry/academic-rc.md. No additional workload repetitions pending. Keep physical testing and authorized residential review separate from the recorded, virtual and simulated evidence.

30 Dec • FINAL ACADEMIC AUDIT AND POLISH. Preserve 1242982 and academic RC1 as rollback. No repeated stress tests. Review all major views in phone and desktop widths, check actual EE calculations and presentation claims, and keep physical tests deferred. No new release on GitHub.

30 Dec • Corrected Windows staging uses npm.cmd run build:windows -- --phone --academic --audit then test:windows with those flags. The --audit flag selects a distinct cache. Refer to the original source at 1242982 for historical RC1 checks. Never replace a sealed archive.

30 Dec • FINAL_AUDIT.md and deliverables/academic-29/TEAM.md are mandatory before examiner preparation. RC3 is the recommended sealed local ZIP. RC2 is the app tested in isolation, RC3 repairs only handout references and adds four research/rollback files. RC1 at 1242982 is immutable. Refer to HANDOFF.md for digests. Never rebuild or rerun stress by default.

1 Jan 2027 • Check PWA upgrades with npm.cmd run test:phone-ui after build. A paired browser can still display a cached older app. Never delete trust or grants to refresh the shell.

1 Jan 2027 • For the phone full-frame update use build:windows and test:windows with -- --phone --academic --full-frame. Separate cache from .relay-cache/academic-audit. Leave RC3 intact.

1 Jan 2027 • Direct recorded CCTV. After npm.cmd run build, run npm.cmd run test:clip using the pinned PP63 file, FFmpeg, Chrome, OpenSSL and test DB. No biometrics on research footage. Keep private clips and derived data off Git. Build and verify the separate Windows edition with --phone --academic --cctv-review.

1 Jan 2027 • Use deliverables/phone/RECORDED-CCTV.md for homeowner steps. Check test:clip, test:home, test:hall and test:exam after changing either intake. Preserve the deployed CCTV Review app and previous shortcut before a later verified disarmed upgrade.
