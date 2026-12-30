# Relay Home | External examiner audit

**30 December 2026 · Final-year Electrical Engineering · Smart Home Security and Emergency Alert System**

**Decision — ready for a supervised, offline academic demonstration.** The best evidence is a functioning local decision chain, a numerically tested virtual protection model and a study that exposes substantial misses. The evidence is insufficient for unattended residential protection, certified fire or electrical safety, guaranteed notification or a claim of field accuracy. Present the work as an engineering prototype.

The [three-person script](deliverables/academic-29/TEAM.md) takes ten minutes with no external connection. Use **Open-Exam-Lab.cmd** from the fully extracted candidate. Confirm **Offline lab**. The separate **Relay Home.exe** runs the real hub. Its global SOS remains a live action even when a simulation is visible.

## Examiner's first five objections

| Priority | Objection | Evidence and action |
|---|---|---|
| P0 before any safety claim | Does it reliably detect intrusions? | Both evaluated crossing paths missed 10 of 20 night-street crossings. The dim passage had false alarms despite zero reference crossings. Never use this result to assert home reliability. Keep independent protection in place. |
| P0 before presenting | Is an alarm on screen proof that help arrived? | No. Distinguish creation, service acceptance, software receipt and human acknowledgement. The archived 259/423 ms figures are emulator/browser round trips. No physical user response was measured. Keep real recipients and SOS off the projector. |
| P0 before presenting | Where are the electrical sensors and relay? | The voltage and current sources, window contacts and breaker are simulations. Laptop AC/battery state gives no mains waveform. Demonstrate the calculation, timing and reset logic. Do not imply hardware protection. |
| P1 before field use | Will a sleeping laptop or suspended phone keep monitoring? | A background hub can outlive a tab. Sleep or a system stall can prevent processing. A sharing phone must remain active. No overnight, locked-phone or physical restart acceptance is on record. |
| P1 before submission | Is this original research or a training exercise? | The implementation and experiments are defensible. There is no new trained detector, calibrated sensor, randomized product comparison or residential validation. Explicitly credit the pretrained models and reused components. |

## Project explanation for a technical panel

An authorized camera or recorder supplies video to a Windows hub. FFmpeg decodes it. The default CPU path uses pretrained YOLOX Nano through ONNX Runtime. The optional research path used DirectML with a second M detector on an RTX 4050. Browser pairing and the optional native Android receiver have separate grants. The responsive browser shows the watch, evidence and recorded activity. The demonstration lab can operate independently of the hub.

The team's contribution is the integration and decision logic. A detector proposes people. The tracker assigns observations using motion and position. The estimated foot point must approach from outside, cross the finite segment inward and persist in the protected region. The Nano rule includes 180 ms of outside qualification, 220 ms inside and a confirming score of at least 0.5. These thresholds do not define a probability of theft. A person first seen inside, hidden feet, merged boxes or poor lighting can produce a miss. A tentative marker cannot independently trigger an alarm. Face hints and replay checks do not establish intent or guarantee identity.

The hub pairs analysis with its own frame and suppresses stale overlays. It keeps feed loss separate from an intrusion. Events can be linked to incidents and optional evidence. The virtual apartment illustrates how a second person can exceed one authorization, how damage can precede a crossing and how a missing contact becomes unknown. A real camera alone cannot directly report a latch impact or broken glass.

Compared with a basic record-and-replay CCTV workflow, the added value is a configurable boundary, traceable decisions, coverage warnings, linked incidents and a testable response path. Modern recorders may already offer analytics. There is no comparative product trial, cost study or proof that Relay Home outperforms a commercial NVR. The local design limits dependence on hosted inference but shifts availability, update and power responsibilities to the laptop.

## Electrical Engineering review

| Panel check | Finding |
|---|---|
| Waveforms | The lab models a single phase with v = √2 V sin θ and i = √2 I sin(θ − φ). V and I are RMS values. Frequency sets the sample clock to 128f. Four cycles contain 512 samples. At 50 Hz the sampling interval is 156.25 μs and the window is 80 ms. The last sample occurs at 79.84375 ms. The interval ends at 80 ms. |
| Calculation | The code estimates RMS from mean squares and P from mean vi. S = Vrms Irms, Q = S sin φ for this ideal lagging sinusoid, and PF = P/S where S is nonzero. At 230 V, 5 A and 60°, S = 1,150 VA, P = 575 W, Q ≈ 995.93 var and PF = 0.50. Over four cycles the ideal net energy transfer is 46 J. At 0° and the same current, P = 1,150 W. This experiment does not hold useful power constant. |
| Waveform interpretation | The voltage and current traces have separate vertical scales. Changing frequency alters the time span while keeping four cycles visible. Peaks use √2 times the RMS setting. There is no physical digitizer, anti-alias filter, calibration or harmonic analysis. The power triangle assumes sinusoidal steady state. |
| Protection | Independent definite-time elements operate below 190 V or above 255 V for 500 ms, and above 10 A for 300 ms. Equality is safe in this teaching model, with a small numerical tolerance. Clearing a fault cancels its pending timer. Changing sag to swell starts the voltage timer again. A trip latches until safe input and explicit reset. Voltage and current stop at the earliest deadline. Current wins a tie by design. |
| Timing | After 400 ms of sag, a new overload loses to the remaining 100 ms of voltage delay. The relay clock is stepped separately from waveform generation. The displayed source current after a trip is the applied input, not a claim of continued physical conduction. The combined drill supplies independent virtual events. |
| Validation | Seven electrical tests include 500 analytical cases over five frequencies, five voltages, five currents and four angles. They check phase, RMS, power, energy, zero load and the sample window. Boundary cases, invalid readings, transient cancellation and six deadline comparisons with 1 ms stepping are separate. This is numerical verification, not instrument validation. |

**Audit corrections.** Three 100 ms overload steps formerly described just the final increment as “Trip after 100 ms”. The log now reports 300 ms of fault and 100 ms into that step. An invalid negative RMS could clear a latch through the direct function interface. It is now rejected before reset. The normal sliders did not permit that input. The scope now shows the actual sweep duration and explicitly labels undefined PF at zero VA. See packages/core/src/electrical-lab.ts, tests/electrical-lab.test.ts and apps/web/home/Lab.tsx in the source checkout.

## Experimental evidence and what to say aloud

- **Night video.** The [four-scene study](evidence/entry/low-light.md) used 408 sampled frames. The two night streets contributed 278 frames and 6,125 person observations. Supported M matched 2,398, with 468 extras and 3,727 misses. Precision was 83.67% and recall 39.15%. The ten extra matched observations moved recall by 0.16 percentage points. Repeated frames are correlated. The same person can contribute many labels.
- **Events.** Across both street directions Nano had 10 matches, 9 extras and 10 misses. M had 10, 11 and 10. Their precision values were 52.63% and 47.62%, respectively. Both recalls were 50%. M missed all three events in scene 195. Both paths can produce irrelevant alarms. A zero denominator is undefined. No conclusion about a home follows from these public scenes.
- **Scoring distinction.** The published study matches reference and predicted events once per direction, maximizing matches and then minimizing absolute timing error. The residential player uses the earliest eligible unused event in sorted order. Both accept −0.4 to +1.6 s inclusive. They can pair individual timestamps differently. A time match is not an identity match. Freeze independent labels and geometry before revealing predictions.
- **CPU.** The [dated comparison](evidence/entry/preview-stress.md) dropped sampled process CPU time from 160.09 to 117.19 seconds while elapsed time rose from 97.742 to 106.525 seconds. The 249 aligned reads are from that pair. A later RC1 regression observed 239 native and 185 delayed reads. “Latest” inside Results selects the newer archived comparison. It is not a live benchmark. CPU seconds do not measure energy consumption.
- **GPU.** The [controlled two-stream run](evidence/entry/concurrent-rc.md) passed 1,800.248 seconds with a competing encoder. All 355 eligible sampled reads matched within 500 ms, with recovery in 5.714 s after the planned restart. Sampling can miss shorter failures. The [previous 16.462 s observation gap](evidence/entry/preview-interruptions.md) remains relevant. No additional stress trial was run for this audit.
- **Alert.** The simulated smoke index 23 → 33 → 45 → 56 needs two consecutive readings at or above 45. Elapsed simulated time is three seconds. Device receipts apply only to the original drill. A changed or missing last reading must lose those receipts. No calibrated smoke concentration, fire detection time or emergency-service delivery was measured.

## First-use and rendered-interface audit

Inspected the actual shared browser app in isolated Chrome profiles. Primary views used 390 × 844 and 1366 × 768, with 320 px and tablet checks on constrained surfaces. The Windows camera selector, recorder controls and phone-sharing states were also checked. The corrected Windows executable passed first and repeat launch with Chrome and Edge, an occupied port, a temporary database, restored data, clean shutdown and a separate automatic-start invocation. Setup images used controlled profiles. Camera footage and QR claims remain outside Git.

| Surface | Finding and correction |
|---|---|
| Installation and orientation | Two launchers can confuse a first-time presenter. The candidate includes START HERE.txt and the three-speaker guide. Extract all files locally. Open the offline launcher for class. A live watch on another process remains independent. Unsigned software or PowerShell policy can block use on managed machines. |
| Laptop access and phone QR | The local browser uses a one-time digit code. Remote browser setup requires trusted HTTPS, a single-use invitation and matching-number approval. Tested generated QR pixels, scanner, reconnect and removal. Browser-profile times after decoding were 7.168 s and 4.848 s. They exclude trust installation and human setup. The one-minute physical target remains open. |
| Camera setup and permissions | Windows distinguishes the native Android event link from browser-based live video on iPhone or Android. The user chooses the home network and recorder, provides a view-only account, previews a channel and saves it. The isolated fixture reached discovery through encrypted save in 3.943 s. It does not establish model compatibility or a two-minute household setup. A denial leaves the watch off. Recheck browser permissions and close other camera apps. |
| Monitoring and editor | Full frame and clear view retain their coordinates. The mobile editor previously pushed Finish editing below the first visible area. The updated 390 px layout keeps that button and Arm entrance fully in view. Stale connection banners are cleared on camera activation or failure. Dark fallback, local Inter, tab focus, reduced motion, contrast, 44 px controls and several aspect ratios were exercised. |
| Activity, incident, Hub and SOS | Incident details distinguish replay, unconfirmed delivery and acknowledgement. The connected Lab previously hid the SOS request result. The result now appears there and identifies the initial status. The dialog warns that SOS is live and needs a receiver. The isolated examiner lab exposes no SOS route. Only a test callback was exercised. |
| Lab and evidence | Reviewed breaker, waveform, triangle, room quiz, visitor, door, window, sensor loss, recording intake and playback, CPU, night, delay and Alert views. Several actions require scrolling on short screens. Present with the desktop view and zoom into slide captures. Amber marks camera setup errors while disarmed. Red remains available for active faults. |

The native Android app, physical iOS Safari installation and OEM notification settings are outside this browser review. The older Windows setup pages retain some earlier theme treatments. Aesthetic consistency there is secondary to preserving verified controls. Headless Chrome timing is not a measure of physical phone responsiveness or accessibility certification.

## Publication and presentation review

Reviewed the editable files, six rendered PDF pages, nine local PowerPoint slides and their notes. The academic table audit reconciles the report and paper with archived CSVs, the deck with the tables and receipts, and the presenter schedule with the timed cue boundaries. Keep the dated files as evidence. Use these qualifications when presenting.

| Material | Examiner correction or missing context |
|---|---|
| [Report](deliverables/academic-29/Engineering-report.pdf), pp. 1–2 | The Windows and mobile paths are implemented. Differentiate native Android receipt, browser rendering and a human response. Virtual contact actions do not come from camera inference. The optional snapshot policy can leave an incident without a photo. |
| Report, pp. 3–4 | The power example and timer ordering agree with the code. “Current” in the CPU table refers to the archived pair. Cite the newer regression and loaded GPU result separately. The 120/132 scripted result tests tracking logic, not end-to-end camera recall. |
| [Research paper](deliverables/academic-29/Research-paper.pdf), pp. 1–2 | Correctly separates frame and event metrics. Previously unused means held out within this project. Model pretraining overlap is unknown. Two night locations and repeated observations do not justify a significance claim. This is a short research draft. A formal submission still needs the institution’s format, author details, related-work comparison and full detector and dataset references. |
| Local deck, slides 1–4 | Screens are previous captures. Slide 2 explicitly lacks confirmed delivery. Slide 3 is simulated. Slide 4 records software receipts only. Do not add the simulated seconds to either round trip. |
| Slides 5–9 | Explain the independent clocks before slide 6. Slide 7 reports one historical pair and unequal observation durations for the failed delayed baseline. Slide 8 uses events rather than boxes. Slide 9 lists work still open. Use the live local controls for small screenshots. |
| [Viva](deliverables/academic-29/VIVA.md) and [team guide](deliverables/academic-29/TEAM.md) | Corrected a suggestion to select 45 as the last reading. That equality case is tested in code. On screen choose 56, 44 or Missing. The ten slots total 600 seconds. Only software traversal has been timed. |

## Independence from ChatGPT and recovery

The extracted offline route uses the packaged node.exe, a loopback-only server, local fonts, graphics and browser code. A clean test process received a system-only PATH. Browser automation denied requests outside the local lab and checked that API reads, writes and service-worker access were rejected. No OpenAI account, API key, ChatGPT plan or running Codex process is part of this execution path. The local Windows hub and recording analyzer also package their own runtimes. Authoring tools are separate from presentation. Subscription expiry itself was not simulated.

Rehearse once on the presentation laptop. If the default browser does not open, use the new loopback address printed by the running launcher. Close it with Ctrl+C afterwards. Keep the original [RC1 verification record](evidence/entry/academic-rc.md) and archive. No dependency on online GitHub documentation is required during the demonstration. The optional connected paths still require a suitable network, permissions and working devices.

## Remaining decisions and field tests

1. **Before the viva, the three students** assign names and genuine contributions, rehearse the handovers, verify projection legibility, test the file picker and default browser, and prepare the local slide/PDF fallback. Confirm department formatting and consent rules.
2. **When the owner supplies footage**, obtain permission to process it and separate permission to show it. Use the [blank worksheet](deliverables/academic-29/residential-evaluation.md) privately. Include exits, pass-bys, close pairs and empty intervals. Record TP, FP, FN, precision, recall and elapsed exposure. Keep private files out of Git.
3. **When the owner is ready**, verify first-time trust, approve and revoke one iPhone and Android, test camera permission denial, visibility changes, network loss and recovery. Separately pair the native Android receiver and test a consented notification under lock. Record what actually arrived.
4. **With physical equipment and supervision**, confirm recorder compatibility and field of view. Observe a real restart, power transition and overnight coverage gaps. These remain open. No need to repeat archived stress tests as a substitute.

**Bottom line.** Demonstrate the controls, the numerical checks, one successful response and one miss. Defend the limits as carefully as the successful cases.

## Reproduction and release boundaries

Use the developer checkout for proof commands. The candidate user does not need development tools.

- npm.cmd run typecheck, npm.cmd run lint, npm.cmd test and npm.cmd run build passed. All 120 tests passed. The build still warns about large bundles. The offline 3D view is loaded on demand.
- npm.cmd run test:home, node --import tsx scripts/monitor-layout.ts, npm.cmd run test:qr -- --wifi and npm.cmd run test:rtsp -- --browser --bundled exercised isolated fixtures. No household network discovery was performed. npm.cmd run test:phone-ui timed out once at Confirm arm during a competing build. It passed in isolation with the same 12-second limit, including capture release and revocation. This does not prove immunity to host stalls.
- python scripts/academic-audit.py --viva reconciles the figures and cue deadlines. npm.cmd run test:rehearsal traversed the ten control sequences using PP63 on the prepared test laptop. The team still needs to verify this on the actual projector.
- The recommended RC3 handover keeps the RC2 application binaries and adds missing offline study and rollback references. Older developer references link to GitHub. For this build use npm.cmd run build:windows -- --phone --academic --audit and npm.cmd run test:windows -- --phone --academic --audit. The separate audit cache protects RC1. The archive verifier is python scripts/academic-archive.py RC3 --verify with unchanged staged inputs. Set RELAY_EXAM_RELEASE to the folder it reports for test:exam and test:hall. Use the original source at 1242982 for historical RC1 comparisons. Keep generated packages and PowerPoint local.
