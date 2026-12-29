# Relay Home | Smart Home Security and Emergency Alert System

**Ten-minute examiner demonstration** · Electrical Engineering · 29 December 2026

Can an entrance monitor distinguish a crossing from a warning, and can the homeowner tell when coverage fails? Ask the examiner to change one input at a time. Every conclusion should be traceable to an observation.

## Before the room opens

1. Extract the full academic ZIP or use the prepared development checkout. Open **Open-Exam-Lab.cmd** and leave its window open. The offline lab runs on this laptop only. Its four tools are Electrical lab, 3D home, Recording and Results. For this route keep the separate live hub closed unless it is already needed for household monitoring.
2. In a separate tab, prepare a second copy of the local lab page on **Recording**. Changing tools closes the recording. Keep the authorized video and matching analysis local. Rehearse with the network disconnected after the build. Avoid projecting personal images, addresses, QR codes, PINs, alert topics or device labels.
3. Open **Results → Alert** and check the archived device receipts. For an optional camera example use slide 2 in the local viva deck. It shows a captured browser test incident with no linked photo or confirmed delivery. Keep pairing deferred and do not play a real alarm.
4. Keep the [existing short walkthrough](../../evidence/entry/examiner.md) available. A failed video, missing consent or unavailable hardware is a reason to switch to explicitly labelled simulation. Do not infer a pass.

## Run of show

| Clock | Mode and controls | Explain or invite a prediction |
|---|---|---|
| 00:00–00:40 | Show the architecture below. Point to the source label in the lab. | “Which facts come from a camera, and which require another sensor?” The Windows hub owns monitoring. An offline browser exercise cannot dispatch an alarm. |
| 00:40–02:10 | **Recorded** · Show the pre-labelled entrance clip. Play a pass-by, jump to an event, step back 0.2 s and use Clear view. | Identify the approach, feet, inward direction and dwell. Count extras and misses. If the positive was missed, show the actual miss. Without authorized footage, demonstrate the line in the prepared research fixture if permitted, or explain the rule with the 3D room quiz. |
| 02:10–03:10 | **Simulation** · 3D home → Visitor. Approach, ring, approve one, unlock and enter. Ask the examiner to choose Second person follows, then Back one step. | Compare one approved arrival against two entries on a single approval. Explain why this rule cannot identify a relative. |
| 03:10–04:10 | **Simulation** · Door. Knock once, repeat, damage the latch, force the door open, then cross. | Have the examiner identify the first alert and the first actual entry. A vibration, damaged lock and confirmed crossing are three different observations. |
| 04:10–05:00 | **Simulation** · Window. Compare approach, glass damage and crossing. Switch to Sensor, disconnect and restore the contact. | The window position becomes unknown on signal loss. A camera alone does not measure broken glass or contact continuity. |
| 05:00–06:00 | **Archived drill** · Results → Alert. Compare 45 followed by 56. Invite the examiner to choose Try 44, Missing and Restore 56. | Two consecutive readings at or above 45 triggered the simulated warning. A missing reading is inconclusive. The three simulated seconds and 259/423 ms device round trips use different clocks. A receipt cannot prove human review. |
| 06:00–07:15 | **Simulation** · Electrical lab. Restore normal load. Compare 60° lag with 0°. Keep 230 V, 5 A and 50 Hz fixed. | Ask what changes when phase shifts. Show the two traces and power triangle. Active power rises from 575 W to 1150 W, while apparent power remains 1150 VA. |
| 07:15–08:40 | **Simulation** · Overload → Step 100 ms twice → Restore normal load. Reapply overload and step 500 ms. Try Reset breaker before and after restoring normal load. Then select Sag and step 500 ms. | A 200 ms overload clears. A sustained overload trips after 300 ms within the 500 ms step. A sag trips after 500 ms. Reset is manual and safe-input gated. Restore and reset again. |
| 08:40–09:25 | **Measured replay** · Results → CPU, Delay, Night → See crossings. | Read both CPU and elapsed seconds. Use See earlier run for the original comparison. Explain why ten extra matched observations left crossing recall at 50% on two night streets. |
| 09:25–10:00 | **Simulation** · Run entry & overload drill. | The entry is a synthetic track. The breaker is virtual. Neither controls mains or sends a message. Close with one limitation and the next field check. |

The [final automated rehearsal](../../evidence/entry/exam-rehearsal-interactive.json) completed ten cues in 600.007 seconds, including the scheduled pauses. It used recorded PP63, simulated contacts, the interactive Alert experiment, archived receipts, electrical logic and both CPU comparisons. Each action finished inside its slot. The [earlier rehearsal](../../evidence/entry/exam-rehearsal.json) predates the interactive alert. A presenter still needs to rehearse in the examination room. See the [report and research paper](../academic-29/README.md).

## Signal and control paths

```mermaid
flowchart LR
  A[Authorized camera] --> B[Windows decoder]
  B --> C[Local person inference]
  C --> D[Outside track → inward crossing → dwell]
  D --> E[Watch incident]
  E --> F[Homeowner activity and evidence]
  E --> G[Configured delivery route]
  G --> H[Receipt when available]
  I[Local recording] --> J[CPU observations at 5 Hz]
  J --> K[Offline gate and score]
  L[Virtual contacts] --> M[Rule and decision history]
  N[AC waveform samples] --> O[RMS and power]
  O --> P[Timed relay and latched trip]
```

Only the live watch has an incident dispatch path. The analysis viewer applies the shared directional tracker to saved observations. It checks the selected video against block hashes. Matching hashes protect against pairing the wrong file with an analysis. They cannot authenticate edited predictions.

## Residential protocol

Use the [blank private evaluation worksheet](../academic-29/residential-evaluation.md) before opening predictions.

- Obtain consent for evaluation and separate permission for projection. Prefer a stable, fixed H.264 MP4 with the approach and feet visible. Keep the original on a private local drive outside Git. No names are needed. The analysis file also reveals movement and belongs in private storage.
- Before viewing predictions, choose the entrance line, inward arrow, protected area and time origin. Fix the scoring method in advance. If placement needs calibration, use a separate pilot clip. Treat the 15-minute evaluation as held out. Record lighting, duration, visibility problems and planned exclusions before revealing output.
- Independently watch the original. Log each inward crossing in seconds from frame zero, one per person, including close pairs. Also log pass-bys, exits, gaps and empty periods. Resolve ambiguous cases before scoring. Do not fabricate an event if none occurs.
- Run **Review-Hall.cmd** once. Select the local file and allow processing to finish. In Recording select the original and the matching `.relay-cache/hall/recorded-….relay.json` file, one at a time if needed. Check playback and set the fixed gate. Enter the independent times, or **none** for an independently verified negative clip. Blank input leaves the run unscored.
- Reveal once. Privately save the exact inputs, model and commit, gate, duration, predictions, misses and extra detections. Record any playback or analysis failure. Pair the earliest eligible prediction to each ordered reference once from 0.4 s early to 1.6 s late. Precision = matches / predictions. Recall = matches / references. A zero denominator is undefined. Report false alerts per observed hour separately. Additional gate or model changes are exploratory.
- The 900-second repeated public clip validates duration and seeking only. Until an actual authorized residential test exists, leave the residential result open. Keep all raw frames, observations and private evaluations out of Git.

## Viva prompts

**Why 512 samples?** Four cycles at 128 points per cycle give 6,400 samples/s at 50 Hz and an 80 ms measurement window. Simulated relay time advances independently of the plot.

**Why use RMS?** A sinusoid averages to zero over a full cycle. RMS represents the equivalent resistive heating value. Average instantaneous voltage times current gives active power.

**Where does reactive power come from?** Under this ideal sinusoidal assumption, Q = VI sin φ, S = VI and P = S cos φ. At 60° lag, Q ≈ 995.9 var. At zero load S is zero and power factor is undefined. No harmonic measurement is implied.

**Which fault wins?** After 400 ms of undervoltage, only 100 ms remains. A simultaneous new overcurrent requires 300 ms. Voltage trips first. Equal deadlines use the current cause. These teaching settings do not specify a real installation.

**What did the team implement?** Integration, frame alignment, association, gate rules, virtual contacts, timed protection, evidence and the user experience. FFmpeg decodes media. Pretrained detectors and ONNX Runtime supply inference. See [third-party notices](../../THIRD_PARTY_NOTICES.md).

**What if the camera is obscured?** A missing or uncertain observation is degraded coverage. Check the incident reason and source freshness. No motion under blindness proves nothing about room occupancy.

**What is the strongest counterexample?** In the [night study](../../evidence/entry/low-light.md), 3,727 of 6,125 labelled observations remained unmatched. Repeated subjects, partial views and street lighting limit transfer. The display change left alarm criteria unchanged.

**How would you defend a negative result?** Show the original reference, measurement window, false positives and misses. Retain the failed run and its reason. Repeat after a specific change with separate footage.
