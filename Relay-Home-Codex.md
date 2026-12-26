# Relay Home | Master build prompt for Codex

Use this document as the standing project brief across three sequential sessions on one laptop. Keep it in the repository root. The three launch prompts and an interruption recovery prompt are at the bottom. Read all sections before implementing the requested session.

## Mission

Act as lead engineer on https://github.com/sooyashhh/Relay-Home. Implement, integrate, run, inspect and fix the software. Planning alone is insufficient. Retain the approved title **Smart Home Security and Emergency Alert System** and product name **Relay Home**. Target an excellent Electrical Engineering final-year demonstration, with an honest and reproducible experiment.

The examiner should watch a person walk past the gate without a critical alarm, enter an armed zone and trigger one explained incident, see a phone alert, then watch a camera loss produce a separate fault and recover. Show the difference between laptop AC loss, video loss and a simulated supply fault. Never infer criminal intent from appearance, face recognition, darkness or power loss.

Constraints: ₹0 additional hardware, no required paid services, no ChatGPT dependency at runtime. Windows laptop, i5-13420H and RTX 4050. Keep CPU fallback. Existing Hikvision, CP Plus and Mi equipment may be available. Exact models and protocols are unverified. One developer, one working tree, one active session. Aim for a usable build by 5 January 2027 and a tested handoff by 8 January. Treat dates as targets. Prioritize a complete working demonstration over feature count.

## Operating rules for every session

1. Read applicable AGENTS.md instructions, this brief, HANDOFF.md and PROGRESS.md first. Inspect git status, current branch, recent commits and diffs. Preserve all user edits, working releases, private settings and earlier academic evidence. Record the starting SHA. Use one local branch feature/relay-final, created from the current intended project baseline once. Reuse it across sessions. If the checkout has unrelated edits, isolate your work and never discard the edits. No force pushes, resets, automatic merges, releases or remote writes.
2. Inspect the actual checkout before choosing dependencies. Start with README.md, package.json, apps/server/src/watch.ts, packages/core/src/watch.ts, packages/core/src/entry-lens.ts, tests/watch.test.ts, evidence/entry/installed-cameras.md and the packaged Windows camera worker. Locate the actual UI, Android, persistence, model and notification paths. Trace one frame through inference, event recording and delivery. Prior documentation describes v1.14, a single active watch, viewer/capture inputs, optional notifications, local snapshots and separate simulations. Verify what changed. Preserve working PIN, consent, SOS, offline, visitor and background features.
3. Maintain concise root files. Extend existing instructions without overwriting them. AGENTS.md holds stable commands and rules, MASTER_PLAN.md holds prioritized acceptance checkboxes, ARCHITECTURE.md records data flow and contracts, DECISIONS.md records tradeoffs and reuse, PROGRESS.md records completed and next work, TEST_RESULTS.md records commands and outcomes, KNOWN_ISSUES.md records unresolved faults and HANDOFF.md records the restart point. Link existing documentation instead of duplicating it.
4. Before editing each small work item write its goal and next check to HANDOFF.md. After each working slice run targeted tests, update evidence and checkpoint only relevant reviewed files in a local commit if Git permits. Record the latest implementation SHA in the handoff or identify the checkpoint by subject. Keep checkpoints useful even if the session ends without warning. Never assume you can see remaining account quota. If interrupted, reconcile the working tree with the last checkpoint first. If blocked on equipment, finish independent fixture tests and leave an exact manual check. Do not wait for routine decisions.
5. Reuse the current TypeScript, React, Express, persistence and Windows launch paths where viable. Avoid gratuitous rewrites, parallel databases, unnecessary services or new OS requirements. No additional agent or concurrent editing session is needed. Work through incomplete critical tasks from prior sessions before optional enhancements. Keep enough time for a runnable release.
6. Never commit credentials, RTSP URLs containing secrets, private video, face data, local databases or notification topics. Use supported local credential storage, redact diagnostics, restrict administrative endpoints to the local machine and keep authorized paired access separate. Use only owner-authorized camera inputs. Keep saved evidence opt-in, bounded and deletable. Never contact emergency services or real recipients during automated tests.

## Reuse shortlist

Inspect upstream documentation, release artifacts, compatibility and current licenses before adopting. Pin versions and checksums where appropriate. Record every adopted dependency, model and binary in THIRD_PARTY_NOTICES.md with source, version, purpose, license and required notices. Verify model weights and bundled codecs separately. These are candidates, not an installation list.

| Repository | Time-saving use | Decision |
|---|---|---|
| https://github.com/AlexxIT/go2rtc | Bridge compatible RTSP feeds to browser-friendly video, share a camera connection | First choice if the existing Windows input cannot decode RTSP. Prove the analysis worker consumes the same live source as the preview. Restrict listeners and stop the process on app exit. |
| https://github.com/agsh/onvif | Node ONVIF device profiles and stream URI lookup | Add an explicit authorized device setup option after manual stream input works. Handle unsupported models gracefully. |
| https://github.com/FoundationVision/ByteTrack | Associate person detections across frames | Reuse compatible tracking logic if needed. Test occlusion and ID changes. Avoid installing the full training stack for one doorway. |
| https://github.com/blakeblackshear/frigate | Reference design for camera roles, zones, event history and restreaming | Study the relevant modules. Avoid importing an entire NVR stack into the Windows demo. |
| https://github.com/microsoft/onnxruntime | Run compatible local models on CPU or supported acceleration | Reuse the existing inference path first. Benchmark before replacing a working detector. |

The five upstream repository licenses reviewed were MIT. Check the exact revisions used. https://github.com/ultralytics/ultralytics carries AGPL-3.0. Do not assume its code or weights have the same terms as the tracker. Adopt only with a documented compatible licensing decision. Treat FFmpeg builds separately. Skip broad comparisons of additional NVR platforms unless a specific blocker justifies one.

## Shared engineering contract

Adapt the existing typed interfaces with backwards-compatible mappings. Keep one event pipeline and one source of truth. Define a versioned observation with event ID, source ID, watch ID, timestamp, source kind (live, replay, simulated), event type, optional track and zone IDs, direction, confidence where available, reason codes and health. Use normalized coordinates and handle rotation, crop, resize and letterboxing. Distinguish missing inputs from measured zero. Persist incidents separately from observations, with severity, related event IDs, evidence references, delivery attempts and acknowledgement. Simulations must never generate real external alerts. Use deterministic clocks in tests.

## Session 1 | Real video to a working intrusion alert | 27–30 December

- Establish baseline build and tests using the checked-in lockfile and scripts. Record pre-existing failures. Preserve the original release. Get a minimal vertical path working before redesigning screens.
- In Windows setup add manual compatible RTSP input, connection test, live preview, select channel, mark zone, arm, disarm and reconnect. Support existing webcam, recorder tile and dedicated viewer paths. Add ONVIF profile selection if viable. Never promise universal brand support. Document model, firmware if known, protocol, channel, codec and verified result. Cloud-only devices get a supported viewer fallback if available.
- Validate one real authorized camera early. If unavailable, build a reproducible local stream test using a permitted fixture and a deterministic event replay. Explicitly distinguish stream transport, actual model inference and synthetic event tests. A working preview alone is insufficient.
- Implement person tracking with a draggable directional line and protected polygon. Use time-based confirmation and a boundary deadband to prevent jitter. Test pass-by, inward crossing, exit, hovering, temporary occlusion and two simultaneous people. Distinguish generic presence from a confirmed zone entry. Audit existing Away mode so generic presence cannot accidentally trigger the same high-priority notification. Preserve independent tamper alarms.
- Raise one incident per meaningful crossing through the existing server. Test repeat crossings after rearm. Handle occlusion, stale frames, disconnect and recovery without treating a stationary scene alone as proof of failure. Show degraded monitoring explicitly. Reuse the current local warning and one existing phone route.
- Exit evidence: build result, repeatable pass-by versus entry test, annotated incident, feed-loss recovery test, and actual camera/phone status. Leave executable commands and the event contract for Session 2.

## Session 2 | Decision logic, emergency response and electrical engineering | 31 December–3 January

- Complete missing Session 1 essentials. Build an explainable controller with disarmed, armed, warning, alarm, acknowledged and recovery transitions. Track camera health independently. Preserve Home, Away and Night modes. Add Vacation only after baseline tests. Keep authorization and alarm clearing explicit.
- Correlate same-source observations in a configurable time window. Record the reasons and timeline. Isolated outside movement stays routine. Confirmed unapproved inward crossing when armed triggers an intrusion alarm. Recent crossing followed by loss of visibility raises a linked warning. Isolated camera loss remains a fault. Avoid duplicate notifications during continuous activity. A possible family match alone never clears alarms. Calibrate any numerical thresholds with trials and document assumptions.
- Implement local alarm, incident history, opt-in evidence, manual SOS, acknowledgement and bounded delivery retries. Reuse the existing Android or ntfy route first. Test with a local mock, then an authorized test phone if available. Separate queued, service accepted, device received and human acknowledged states. Use a clearly marked test recipient for escalation drills. Preserve local operation during internet loss. Add Telegram, video clips and additional contacts only if core delivery is reliable.
- On Windows read actual laptop AC/battery state using a supported OS interface. Show AC connected, battery or unknown. Debounce transitions and log recovery. Unplugging a charger demonstrates laptop power transition only. Never infer a household outage, intentional sabotage or measured mains voltage from it.
- Add a visibly isolated Electrical Protection Lab. Generate sampled single-phase voltage and current waveforms with configurable amplitude, frequency, load and phase. Calculate RMS voltage/current, active power as mean instantaneous product, apparent power and power factor with zero-load handling. Model timed over/undervoltage, sustained overcurrent, virtual breaker trip and manual reset. Document sample rate, window, thresholds, units and delays. Add inverse-time curves only with a cited equation and checked examples. No real mains control.
- Test with ideal 230 V RMS, 5 A RMS sinusoidal signals at 50 Hz and 60 degrees phase displacement over whole cycles. Expect 1150 VA, 575 W and PF 0.5 within specified numerical tolerance. Add zero-load, brief transient, sustained fault, reset and recovery tests. Demonstrate a simulated fault alongside a replayed intrusion with persistent source labels and no external dispatch.
- Exit evidence: passing decision table, notification retry and deduplication tests, numerical results, OS power status verification or pending hardware check, and stable UI data contracts.

## Session 3 | Phantom-inspired product, experiments and handover | 4–8 January

Begin the visual system in the earlier sessions for every new screen. Finish the full experience here. Prioritize a tested Windows build by 5 January, then experiments, documentation, packaging and recovery.

- Give the entire product the visual character of Phantom Wallet with original Relay Home branding and icons. Deep charcoal #1C1B20, elevated #28272D, lavender #AB9FF2, near-white text, dark text on lavender, restrained status colours, Inter or Geist, 16–24 px radii, soft pill controls and brief motion with reduced-motion support. Reserve red for urgent states. No wallet terminology, copied mascot, token charts, neon glow, fake metrics or decorative gradients.
- Make Home camera-first. Use a strong armed-state heading, source health and last fresh frame, one large live preview, a compact mode switch, primary arm/disarm control, accessible SOS and a short recent activity list. Use a quiet desktop sidebar and mobile bottom navigation. Present activity like a clean transaction history, with a detail sheet for evidence, reasons, delivery and acknowledgement. Put Devices, Electrical Lab, Settings and the existing 3D simulator behind secondary navigation.
- Apply the same design to onboarding, preview, camera errors, permission denial, offline, empty history, reconnecting, PIN, alerts, loading and confirmation states. Preserve Android compatibility. Test keyboard focus, contrast, touch targets, narrow screens and long event text. Inspect screenshots at 1366×768 and 390×844. Verify layout and interactions visually and fix failures. Clearly distinguish responsive web testing from a native Android build.
- Compare motion-only, person-only and integrated logic on identical labelled cases. Separate tuning and evaluation clips. Aim for 100 controlled trials if feasible. Log actual counts, misses, false alarms, precision, recall, median and p95 latency, FPS, CPU/GPU/RAM where available. Define timing endpoints and denominators. Separate actual footage, fixture replay and synthetic results. Never invent a trial, screenshot, reference or outcome.
- Run applicable typecheck, lint, unit, browser, watch, packaging and launch checks from package.json. Rehearse fresh startup, offline operation, camera interruption, recovery, alert acknowledgement and restart. Verify models and binaries load without a development subscription. Preserve the last working build. Provide a one-click Windows launcher, exact installation and rollback instructions and troubleshooting for missing dependencies.
- Produce a short examiner script, architecture and control diagrams, experiment CSV and results table, report, slide deck, paper draft and viva questions using the existing academic tooling where possible. Label unverified claims and unfinished exports. Do not overwrite historic results or submit anything externally. Explain which algorithms and control decisions the team implemented and which components came from upstream.
- Final release checklist: real camera status, locked-phone test status, offline proof, known limitations, launch command, artifact paths, rollback point and a five-minute demo anyone in the team can repeat.

## Scope control

If time is tight, protect one real camera, directional intrusion, an explained alert, feed-failure recovery, one delivery route, AC transition, tested electrical simulation, polished Home/Activity and reproducible launch. Defer simultaneous cameras, advanced face matching, climbing, tailgating, fall/fire models, more alert providers and new 3D work. Keep existing working functionality intact. Do not claim smoke, gas, burglary or medical diagnosis from uncertain visual evidence.

## Handoff format

Rewrite HANDOFF.md concisely after each slice. Include session and phase, branch and last implementation commit, uncommitted files and why, working features with proof, exact commands and outcomes, skipped checks and reasons, known defects, first unfinished acceptance test, next three actions with file paths, launch and rollback instructions. Include no secrets. At session end report what changed, what was tested, what still needs equipment and the first command to run next.

## Copy one launch prompt per session

### Session 1

Read Relay-Home-Codex.md in this checkout as the standing master brief. Start Session 1 now. Inspect and preserve the current project, initialize the handoff files and implement the real camera-to-incident path. Run tests and checkpoint after each working slice. Continue through Session 1 without stopping at a plan. Finish with a handoff for Session 2.

### Session 2

Read Relay-Home-Codex.md, AGENTS.md, HANDOFF.md and PROGRESS.md. Reconcile git status and recent commits with the last checkpoint. Resume any incomplete Session 1 essentials, then implement Session 2 end to end. Preserve the working camera path. Test the controller, delivery and electrical calculations. Checkpoint frequently and leave Session 3 a precise handoff.

### Session 3

Read Relay-Home-Codex.md and the current handoff, progress and test records. Resume unfinished essentials first. Execute Session 3 through the Phantom-inspired redesign, visual inspection, validation, packaging and academic deliverables. Fix regressions, preserve a working build and return exact launch instructions, evidence, artifact paths and remaining limitations.

### Recovery after an unexpected interruption in any session

Read Relay-Home-Codex.md, AGENTS.md, HANDOFF.md and PROGRESS.md. Inspect the actual branch, log, working tree and diff. Recover unfinished work without discarding changes. Run the smallest relevant check, then resume the first unfinished acceptance item in the interrupted session. Keep updating the handoff after each working slice. Do not restart the project or advance a phase merely because a new chat opened.
