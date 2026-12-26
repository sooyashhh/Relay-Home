# Relay Home | 24-day Codex build prompt

Build **Relay Home**, an AI-based smart home security and emergency monitoring system for a final-year Electrical Engineering team in Nashik, India. Treat this file as the team's final project specification. It supersedes the earlier concept. Implement the project in the repository, run it and verify it. A plan alone is insufficient.

**Academic title** — AI-Based Smart Home Security and Emergency Monitoring Using Household Routine Learning and Virtual Sensor Simulation

**The question we will defend** — Can a system that learns a household's routine distinguish unusual activity from ordinary variation more accurately than fixed rules? How long does it take for an observable change in the virtual home to become an alert on a phone?

**Why software matters** — The same household can be replayed under controlled conditions. Faculty can change one event, compare two detectors on identical evidence and inspect mistakes without installing sensors or staging a real emergency. Explain the limits of transferring synthetic results to real homes.

## 1. Design around a live examination

Build this demonstration first and preserve it through every milestone.

1. An examiner signs into a separate portal on a second browser or device. A laptop displays a furnished two-bedroom flat from directly above. A paired Android phone shows the same home. Both resident interfaces are read-only.
2. The examiner privately chooses one of two trials. In one, a fictional resident returns at a familiar time. In the other, the same entry sequence occurs at an unusual time for this home. A neutral run ID appears on both monitoring screens.
3. The simulator produces observations. A conventional rules engine and a trained model receive the same measurements. Neither receives the selected scenario, identity of the trial or its expected outcome. No handler may create an incident simply because a scenario button was pressed.
4. The resident sees what changed, where it happened and the evidence. A genuine model explanation might say “Entry activity at this hour occurred on 1 of 28 training days.” Use values computed from the actual history. A rare entry alone warrants a review flag, never a claim that a theft occurred.
5. Faculty reveal the trial in their portal after the observation window. Show both detectors' decisions, any missed or false alerts and measured delays. Scrub the recording to show precisely what was known at the decision point.
6. Run a second drill such as kitchen smoke. Show the room highlight, alert tone, evidence timeline, simulated family notifications and a clearly fictional call. Disconnect the internet while keeping the local network connected. Prove that the phone still receives the next event once, with the same incident ID as the dashboard.

Do not force a model victory, manufacture measurements or hide a false alarm. A surprising outcome should be easy to inspect.

## 2. Product boundaries and roles

- The home, people, sensors and emergencies are entirely virtual. No installed IoT equipment, webcam, microphone, real contacts, SMS, emergency numbers, live dispatch or physical switching. Use fictional names and data. Mark the experience “Simulation” and every call or notification “Drill”.
- Resident Android app and web dashboard support viewing, room selection, zoom, theme, local sound preferences, evidence, history and replay. No appliance switches, lock controls, emergency injection, manual SOS, remote shutdown or user-driven changes to incident state. Muting a sound locally never changes an incident.
- A separate examiner portal is the sole user interface for initiating scenarios. Support selection, start, pause, resume, end, reset the current run, repeat with the same seed and post-run reveal. Show connection readiness, available clients and whether audio is enabled. Use manual triggers only. Ordinary routines continue between drills. Never generate random emergencies.
- Use server-enforced roles on HTTP, sockets and replay endpoints. Only paired faculty sessions may issue commands. Use short-lived pairing codes, separate viewer and examiner credentials, bounded retries, request validation, safe defaults and an audit trail. Never embed examiner secrets in frontend bundles. Do not publish or contact external services without authorization.
- Provide a read-only **Engineering view** for the viva. Make it easy to switch back to the clean resident experience.

## 3. Deliver in 24 calendar days

Day 1 is 12 December 2026 in India. Day 24 is 4 January 2027, counting today. This is a planning window, not a verified subscription renewal date. Aim to have the presentation package ready by Day 21, 1 January. Preserve three days for recovery. Advance immediately when a check passes. Never wait for a calendar date. On a later start, use available time to catch up without changing the end date. Do not assume future unattended runs.

Follow AGENTS.md and continue from HANDOFF.md. One model works at a time on this one project. Reuse previous code and preserve all working features. Treat this schedule as a dependency order. If the work is ahead of schedule, proceed to the next step in the same session.

### Daily build order and evidence

| Day | Date | Deliverable that can be checked |
| --- | --- | --- |
| 1 | Dec 12 | Check Windows, Node, JDK, Android SDK, emulator and MongoDB availability. Inspect existing work. Create workspace and local health check. Start the debug APK build as early as possible. |
| 2 | Dec 13 | Open a native Android screen in an emulator or on a phone. Connect it and the React dashboard to the same server run ID. Test a tiny top-down 3D scene. |
| 3 | Dec 14 | Pair the examiner. Trigger a kitchen drill that emits sensor readings. A rule creates one persisted incident. Verify the viewer role cannot start it. |
| 4 | Dec 15 | Show the same incident ID on Android and web, with room, evidence and sound. Restart and retrieve the incident from MongoDB. Record the first end-to-end rehearsal. |
| 5 | Dec 16 | Create the full apartment geometry, shared room coordinates and lighting. Test pinch or tap zoom on Android. Decide the phone renderer now. |
| 6 | Dec 17 | Add family paths, ordinary schedules, learned entry profile and the paired normal versus unusual entry experiment. Confirm scenario labels never enter the feature vector. |
| 7 | Dec 18 | Add smoke, fire, LPG and possible unauthorized entry with benign comparisons. Test the simulated family inbox and drill call. Keep a working APK. |
| 8 | Dec 19 | Implement V/I/P, voltage fluctuation, overload and short-circuit drills. Verify the worked example and power-flow overlay. |
| 9 | Dec 20 | Implement distress and fall trials. Finish controls for all trial families and run the role and duplication tests. |
| 10 | Dec 21 | Finish the incident timeline and synchronized replay. Save a run, restart the server and replay silently. |
| 11 | Dec 22 | Integrate live inference, history-based explanations and conventional rules. Confirm parity, rule-only fallback and blind trial reveal. |
| 12 | Dec 23 | Run held-out evaluation and routine-feature ablation. Display measured counts, confusion matrices and errors, with links to underlying trials. |
| 13 | Dec 24 | Add real trace-based architecture and response timing. Measure repeated foreground runs without accelerated playback. Start filling report tables from evidence. |
| 14 | Dec 25 | Verify the complete demonstration with the internet disconnected and LAN retained. Test cached histories and loss of the local server. Save an offline rehearsal build. |
| 15 | Dec 26 | Finish online sync, queued retries and deduplication with a second local service if no remote host is configured. |
| 16 | Dec 27 | Finish furniture, emergency effects, resident motion, loading states, light and dark mode. Inspect desktop and phone screenshots. Freeze feature scope. |
| 17 | Dec 28 | Run the full acceptance table, fix critical defects and build a standalone APK that launches without Metro. Capture final images and freeze the measured results. |
| 18 | Dec 29 | Produce and inspect report DOCX and PDF with worked examples, real screenshots and benchmark figures. |
| 19 | Dec 30 | Produce the IEEE-style draft and presentation with notes. Check every number against the frozen results. |
| 20 | Dec 31 | Finish guides and rehearse a clean start on another profile or machine. Verify a second-device or emulator demo and rehearse the three-minute script. |
| 21 | Jan 1 | Assemble the full release. Extract a clean copy, launch locally without Codex and without internet after setup, verify the APK and open the academic files. |
| 22 | Jan 2 | Reserve for critical failures. Repeat a blind faculty trial and the internet outage test on the presentation machine. |
| 23 | Jan 3 | Rehearse with a teammate. Fix only blocking issues. Repeat affected tests and update evidence if results changed. |
| 24 | Jan 4 | Verify backups and local launch. Freeze the final copy. No dependency upgrades or redesigns. |

### Deadline rules

- Day 4 is the first critical check. If the APK is blocked, keep the web drill runnable and isolate the build error immediately. Prioritize repairing Android before expanding scope. An emulator build is acceptable for rehearsal. Never mark physical phone testing complete without a device.
- Use one two-bedroom apartment, a single shared scene, reusable scenario definitions and one interpretable classifier. Choose the pre-rendered top-down 3D scene with interactive layers on slower phones if live rendering is unstable. Preserve an actual dedicated Android application and the 3D web scene.
- When behind, remove decorative variants, extra charts, alternative dwellings and public deployment from the workload first. Retain the examiner portal, selected scenarios, measured ML comparison, offline operation and academic files. Start the report outline and save real screenshots as each feature ships.
- Freeze the tested dependency versions. Provide local start, health check, verification, backup and restore commands for Windows. Save source, lockfiles, trained artifacts, data fixtures, prepared local dependencies where appropriate, APK, guides and papers in a user-controlled project folder. Exclude credentials, signing keys and unrelated data. Never make the trained model or classroom demo depend on a running AI coding session or paid inference.
- If an acceptance check remains blocked, label it openly with the exact cause and shortest recovery procedure. Include a recorded rehearsal as backup only if one was actually captured. Never pass off a recording as a live test.

## 4. Architecture that survives the college demo

Use MERN wherever practical with one shared TypeScript workspace and locked dependencies. Prefer a small number of processes the students can explain.

| Component | Implementation |
| --- | --- |
| apps/android | Dedicated React Native Android application with native navigation, bundled assets and SQLite cache. Build a standalone installable demo APK that runs without Metro. A web shortcut or a wrapper of the whole dashboard does not qualify. |
| apps/web | React, Vite and TypeScript for the projector dashboard, engineering view and separately authenticated examiner route with independent layouts. |
| apps/server | Node.js, Express, Socket.IO and Mongoose. The laptop owns the simulation clock, inference, rules, incident grouping, replay and local persistence. |
| packages | Shared schemas, units, model feature definitions, deterministic simulation logic, event contracts and scene metadata. Keep ground truth in private server modules. |
| ml | Python and scikit-learn for training and reproducible evaluation. Export preprocessing and model parameters for local Node inference. |
| data | Local MongoDB for durable runs, samples, model versions, delivery receipts and incidents. Use IndexedDB for web history and SQLite on Android. |
| assets | Locally bundled 3D assets, outlines, texture maps, typography, icons and sound, with an asset licence register. |

### Online, offline and reconnect

Default to a laptop-hosted session on the same trusted Wi-Fi or hotspot. The server on that laptop is authoritative both with and without internet. A prepared session must require no paid service, CDN, external font, download or remote inference. Include a local MongoDB startup and health check. Provide Windows 11 PowerShell setup for the actual versions used.

Implement online mode with a configurable authenticated remote service for syncing completed fictional runs and viewing synced history online. Include its code and a local second-process test configuration so the team can prove sync without buying hosting. Keep cloud credentials server-side. Never represent a test endpoint as a deployed cloud service.

- On loss of internet, continue the local session automatically. Persist unsynced records in an outbox. Retry on recovery with idempotent writes. Demonstrate one remote record per run after repeated reconnects. Remote availability must never block a local alert.
- If a client loses access to the laptop itself, show “Disconnected” with the age of the last observation. Retain cached history. Pause live indicators and disable commands that cannot be confirmed. Restore from the last sequence plus a fresh snapshot. Never claim disconnected devices can exchange live events.
- Use monotonically increasing sequence numbers per run, unique event and incident IDs, a simulation timestamp and server receipt time. Reconnect must not duplicate an incident, call, family alert or sound. Replay is read-only and silent by default.
- Provide a pairing flow for a physical Android phone plus an emulator alternative. Verify the local endpoint, Android networking policy, host address, firewall instructions and secure transport for the chosen build. Scope demo-only network settings narrowly. Do not disable security checks globally. Prepare a one-laptop fallback with an Android emulator and two browser profiles.

## 5. Virtual home and scenario library

Use a seeded clock, independent fictional residents, ordinary weekday and weekend schedules, a walkable room graph and a sensor layer. Keep simulation state, measurements, model decisions and the examiner's answer key separate. Each run starts with a short ordinary period and ends with a recorded recovery or an explicit end-of-drill marker. Repeat with the same seed to reproduce observations. Simulated timing may be accelerated, but the measured UI delivery test must run at real speed.

Implement the following manually selectable trials. Use measured or synthetic sensor quantities with units and documented noise assumptions. Any uncalibrated smoke or gas signal must use a labelled synthetic index.

| Trial family | Observable evidence | Benign comparison |
| --- | --- | --- |
| Possible theft, intrusion or unauthorized entry | Virtual door contact, occupancy, room transitions and simulated item-presence changes | Expected family return or routine item movement |
| Smoke and fire | Smoke trend and simulated temperature trend, each available separately | Short cooking-related change |
| LPG leakage | Rising virtual gas index and its duration | Stable background with measurement noise |
| Electrical overload | Sustained high branch current and rising active power | Brief ordinary load increase |
| Short-circuit drill | Predefined virtual fault indication and interruption of supply | Scheduled supply interruption with no fault indication |
| Voltage fluctuation | Virtual RMS voltage sequence over time | Small ordinary variations |
| Possible medical emergency | Simulated distress signal or unexpected inactivity with context | Scheduled rest |
| Possible elderly fall | Virtual movement, posture change and subsequent inactivity | Sitting or lying down normally |

The simulator may animate physical changes, but scripts must never determine detector outputs. Keep hidden trial labels, future events, scripted actor roles and scenario-specific asset names out of public telemetry and inference inputs. Only show effects supported by the current virtual scene. Do not label a person as a thief or assert a medical diagnosis. Keep every outcome inside the simulation.

### Electrical engineering scope

Use basic voltage, current and active power for a simplified 230 V, 50 Hz single-phase household. Show a few named branches and corresponding room loads. List assumed appliance wattages and fixed power factors. For a simple shared power factor, use P = V × I × PF, with V in RMS volts, I in RMS amperes and P in watts. If modelling purely resistive loads, state PF = 1 explicitly. For differing power factors, sum active powers correctly and document how total current is obtained. Treat loss of supply and missing voltage differently. Do not divide by zero.

Give the examiner a “Show calculation” action for a recorded sample. Include a test where 230 V and 5 A at unity power factor produce 1,150 W. At zero supply, model de-energized loads as zero and missing telemetry as unknown. Map the electrical animation to actual simulated circuit state. A power-flow line should stop when its branch is de-energized. Do not claim transient analysis, verified short-circuit physics, protection design or hardware validation.

## 6. Genuine AI with an understandable comparison

Start with a specific, teachable ML problem. Keep all model claims scoped to what was tested. Expand it with live causal observations and the routine-feature ablation before the final evaluation. Learn what activity is typical for each synthetic household, then classify unusual observed behaviour. An unusual routine and an emergency are different outcomes. Use explicit simulated hazard signals for rule-based emergencies even if the model finds the household routine normal.

1. Generate multiple synthetic households and days with varied schedules, benign exceptions, timing jitter, sensor dropouts and manually defined anomaly episodes. Create a separate offline benchmark runner. No automated injection into live presentation sessions.
2. Learn a per-household baseline from earlier normal days. Estimate room occupancy by time of day, entry-time frequencies and ordinary room transitions. For an unseen household, allow only its defined past calibration period. Never learn from a presented drill or its future observations.
3. Train an interpretable binary classifier such as regularized logistic regression on causal features including deviation from learned routine, recent occupancy, time since activity and past sensor changes. Use a conventional fixed-rule detector as the baseline. Give both methods the same underlying observation history. Show each method's actual coverage. Report explicit hazard rules separately from behaviour-classification results.
4. Partition households and runs before creating windows. Keep test profiles disjoint from training profiles. Fit preprocessing on training data, tune thresholds on validation data and freeze the final model before evaluating. Keep showcase trials separate from the final benchmark. Define labels independently of the baseline rules.
5. Use an allowlist of input fields. Exclude button IDs, expected labels, run names, seeds, scenario type, hidden intent, future duration and post-event values. Test that identical observation prefixes generate identical predictions for the same model and prior history, even when the private scenario labels differ.
6. Export feature order, preprocessing, weights, intercept, threshold and model version. Include training, export and evaluation commands. Compare Python and Node predictions on shared fixtures to a stated tolerance. With missing model assets, clearly display “Rules only” and leave ML metrics unavailable.
7. For each decision, show current evidence, a learned reference, the two largest relevant signed feature contributions and a short plain-English explanation. Mark a rule as a rule and a model score as a model score. Do not invent a confidence percentage. Use deterministic text from the decision record. No LLM is required.

### Evaluation and timing

Use a fixed, documented observation window for each labelled trial and a defined decision rule such as “at least one alert within the window.” Count one binary outcome per trial. Include normal trials and matched benign examples. Report results for the same eligible trials side by side. Document the number of subjects, trials, prevalence, excluded examples and seeds.

- Show raw TP, TN, FP and FN values, a labelled confusion matrix, accuracy, precision, recall and F1 for both methods. Include false alarms and misses. Mark zero-denominator metrics unavailable. Let a viewer open an example from each populated matrix cell.
- Compare the classifier with and without learned routine features on the same split so the benefit of personalization can actually be tested.
- Separate simulated detection delay from real delivery latency. Record the first relevant observable change, decision, server dispatch, client render receipt and simulated notification time. Compute detection delay on the simulation clock. Measure dispatch to returned render acknowledgement on the server's monotonic clock and label it as a round trip. Never subtract unsynchronized phone and laptop clocks.
- Report median and p95 for repeated timed trials with sample counts and misses reported separately. No speed claims from accelerated playback. These are software response measurements, not human or emergency service response times.
- Generate one versioned JSON result file and raw CSV records used by the UI, report, paper and slides. Never put invented values in empty charts. Discuss synthetic-data bias, the gaps between simulated and real sensing, and cases where a simple rule wins.

## 7. Make the interface distinctive

Aim for an Apple-inspired, minimal interface with a carefully lit architectural model as the futuristic element. Original branding and assets only. Study these award-winning app references when available. Use Flighty's information hierarchy, Gentler Streak's contextual charts and Oko's accessible feedback. Do not copy their screens.

- [Flighty](https://developer.apple.com/news/?id=970ncww4)
- [Gentler Streak](https://developer.apple.com/design/awards/2024/)
- [Oko](https://developer.apple.com/news/?id=58c4urmu)

### The floor plan is the main screen

Create an original, roofless, furnished Indian 2BHK viewed directly from above using an orthographic camera. Preserve orientation during zoom. Use room proportions that make architectural sense, doors with clearance, a tiled bathroom, cabinetry, a dining table, soft upholstery, beds, rugs, realistic wood grain, subtle daylight, contact shadows and warm practical lights. Make it feel occupied without filling every space. Use consistent scale, PBR materials, baked ambient occlusion and local compressed assets. Include asset source files or reproducible generation scripts.

Use Three.js on web. Prototype the Android renderer by Day 2. Share geometry, room IDs, camera bounds and scene coordinates. A dedicated native scene component or a locally bundled WebGL scene embedded only within the native Android screen is acceptable. Keep navigation, local storage, history, alert handling and settings native. For weaker phones, provide an optimized top-down render generated from the same 3D scene with synchronized interactive overlays. Identify which rendering mode was tested.

- Animate fictional residents walking along valid paths through doors. Use simple rigged figures with natural gait, turns and seated poses. Their positions must agree with virtual occupancy sensors.
- Animate smoke and fire only for the appropriate virtual scene. Protect evidence readability. Use smooth room emphasis and a return-to-home gesture. Selecting a room must never change its state.
- Provide an optional electrical overlay with subtle moving paths derived from the simulated readings. Explain that motion encodes relative load, not literal electron travel.
- Use a light theme with warm porcelain surfaces, graphite typography and muted teal selection. Use a dark theme with ink surfaces, softly lit walls and cool mint selection. Keep amber and red reserved for alert meaning. Use local type, tabular numerals, restrained shadows and a consistent spacing scale. Support reduced motion, keyboard use, screen readers, labelled states and generous touch targets.
- Desktop at 1366 × 768 should show the home as the primary visual, one concise status line, a slim evidence inspector and a time cursor beneath the plan. Android should use a full-width scene, one status sentence and a bottom sheet. Keep Home, Incidents and Insights easily reachable. Give faculty a much simpler control layout.
- Avoid identical KPI card grids, decorative gauges, neon outlines, animated wallpaper, generic AI badges, stock hero illustrations, oversized marketing headings and unnecessary glass effects. No fake live values or placeholder buttons.

### Emergency mode, replay and engineering view

Keep the floor plan visible during an emergency. Highlight the room, state the observed change in plain language, show timestamps, live evidence, source and severity, and play an opt-in alert sound once per incident. Support a silent rehearsal. A simulated call and family inbox must never open the actual dialler or messaging app. Use fictional delivery states. Log onset, detection, alert, simulated contact and recovery. Deduplicate repeated samples. A room that still has an active condition cannot appear clear merely because a tone stopped.

Replay must reconstruct the same family positions, sensor readings, room effects, power overlay and decision evidence at the same cursor time. Keep replay separate from live notifications. Build a working architecture diagram in Engineering view. Follow one selected event through simulator, observation stream, rules and ML, incident service, persistence and clients. Highlight nodes from actual trace records. Display missing stages as missing. Keep the examiner-only answer key behind its role boundary.

## 8. Test the system before presenting it

Run type checking, linting, unit and integration tests, a production web build, the Android build and browser/device checks. Use Playwright for web flows and a suitable Android emulator or physical device for mobile flows. Never label an unrun device test as passed. Record the tested browser, Android version, resolution, renderer and build version.

| Acceptance check | Evidence to retain |
| --- | --- |
| Viewer attempts an examiner action | Server denies it on both REST and Socket.IO. Viewer cannot retrieve the answer key. |
| Same run, same seed | Observations and recorded decisions repeat. Any real delivery timing is measured afresh. |
| Matched normal and abnormal trials | Each detector produces its own output. Changing a hidden trial label alone leaves inference unchanged. |
| Every selected emergency family | One reproducible drill, a benign comparison and a useful evidence view per family. |
| Internet lost, local network stays up | Android and dashboard show the same incident. The queued record syncs once when service returns. |
| Phone loses local connection | Readings become stale, cached history remains accessible and reconnect produces no duplicate calls or sounds. |
| Model removed or sensor missing | Honest fallback and missing-data handling. No made-up score, zero reading or all-clear. |
| Replay after restart | Saved run opens at the right observation and creates no live side effects. |
| Academic numbers | Recompute metrics from the raw predictions. Check against the UI, paper, report and slides. |
| Fresh device start | Standalone demo APK opens without the development server. The local project backend is documented and discoverable. |

Inspect actual screenshots at 360 × 800 and 412 × 915 on Android and 1366 × 768 and 1920 × 1080 on desktop. Inspect both themes and normal, emergency, disconnected and replay states. Check that a projected label is legible, a finger can select small rooms and effects do not hide the evidence. Check responsive examiner controls on a second device. Measure frame performance and fix rendering bottlenecks before adding detail. Capture real screenshots only.

## 9. Academic and release package

Generate these deliverables from the implemented and tested project. Place final files in a clearly organised deliverables directory and keep reproducible source files. Write in clear English suitable for a final-year Electrical Engineering viva.

1. **Complete final-year report, editable DOCX and PDF.** Use the supplied SPPU or college template if present. Inspect it before formatting. If absent, create a complete editable draft with conventional engineering chapters and mark institutional formatting pending. Use placeholders for unknown student details, signatures, guide approvals and dates. Include problem, objectives, motivation for software, scope, literature, architecture, simulation assumptions, V/I/P worked example, AI training, tests, results, limitations, conclusion, future work and references. Never assert college approval.
2. **IEEE-style research paper draft, editable source and PDF.** Use a two-column conference layout where feasible. Focus on household personalization versus conventional rules. Include reproducible methods, results from held-out trials, error analysis, limitations and verified citations. Do not invent papers, DOIs, affiliations, acceptance, authorship or performance claims.
3. **Professional PowerPoint, editable PPTX.** Target 12–15 slides with speaker notes, original diagrams, real application screenshots, the examiner's trial, a worked electrical example, evaluation and limitations. Make chart text readable from a projector. Avoid generic AI artwork. Render and check every slide.
4. **Installation and code guide.** Include exact Windows 11 PowerShell commands, prerequisites, dependency versions, .env.example, local MongoDB, online sync configuration, training, model export, Android APK build and install, emulator networking, phone pairing, sound check, offline rehearsal, troubleshooting and a demo-only reset. Explain the important files and trace one observed event from simulation to screen.
5. **Runnable package and evidence.** Include source, lockfiles, scripts, model artifacts, synthetic data generation, a small replay fixture, raw predictions, benchmark results, screenshots, architecture diagram, APK if built, web build, test summary and a three-minute demonstration script. Never include credentials or signing keys.

Inspect exported documents and slides for missing figures, clipped text, invalid citations and inconsistent data. If a toolchain is unavailable, finish all feasible work, include buildable sources and document the specific missing step. Do not substitute a screenshot of an app for a working application.

## 10. Start or resume now

For an existing project, resume the unfinished step recorded in HANDOFF.md. Check files and test results before editing.

On a fresh project begin with the smallest working path from examiner command to independent sensor observation, conventional detection, persisted incident and a visible update on both clients. Establish a real Android build and the 3D rendering approach early. Then complete the remaining milestones, replacing any temporary fixtures with working logic. Do not ask the team to repeat preferences already recorded here.

When reporting progress, distinguish implemented, verified, unverified and blocked items. If the session ends, update HANDOFF.md with the exact next command and unfinished acceptance checks. At completion, give us the commands to run the demo, where to find the Android APK and academic files, the actual benchmark outcome, the test evidence and remaining limitations. Keep every design choice explainable by the students who will present it.
