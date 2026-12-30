# Relay Home | Three-person examiner demonstration

**Smart Home Security and Emergency Alert System · Electrical Engineering**

Our question is whether a household can distinguish a person passing by, an actual entry, a missing sensor and a warning that never reaches anyone. Our second question is how a protective decision changes when a fault persists. We can demonstrate both decision processes on a laptop. We have not validated a household installation.

## Assign the roles before entering the room

| Speaker | Own this explanation | Hands-on responsibility |
|---|---|---|
| A · System and evidence | Architecture, camera geometry, trajectory rule, evaluation and limits | Open the local lab, keep time, operate the 3D home and give the closing result. |
| B · Security and response | Authorization, sensor state, smoke decision and receipts | Operate visitor, door, window, contact and Alert exercises. Keep a finger on the fallback slide numbers. |
| C · Electrical protection | Sampling, real and reactive power, timing and latch | Set the four circuit inputs, run the trip sequence and challenge the examiner to predict the winning timer. |

Assign names privately. These are speaking roles. Give accurate personal development credits if asked, including reused libraries and any AI assistance. Each person should be able to explain one other section.

## Preflight

Use the new extracted candidate in a separate folder. Keep RC1 available for rollback. Open **Open-Exam-Lab.cmd**, leave its window running and confirm **Offline lab**. If there is a live SOS button, switch to the isolated launcher. Do not interact with a real watch. Open the local slide deck and PDFs in advance. Use a local browser with no sign-in prompt. Check projector zoom, screen edges, power and sleep settings. Keep private windows closed and use a non-personal desktop.

Have slides 2, 3, 4, 5, 6 and 8 ready. Also keep the [two study tables](../../evidence/entry/low-light.md) and [CPU comparison](../../evidence/entry/preview-stress.md) open locally. No phone, Internet or recording is needed for the primary sequence. The optional recorded segment replaces the corresponding slot. It never increases the clock.

## Ten minutes, including handovers

| Clock | Speaker and controls | Words to use |
|---|---|---|
| 00:00–00:40 | A · Slide 1, then point to Offline lab | “A conventional recorder gives us footage to inspect. We ask which observations justify a warning, how long a fault must persist and whether the warning arrived. Today the camera data are archived, the contacts and breaker are simulated, and the controls you change are running locally.” |
| 00:40–02:10 | A · Slide 2, **3D home → Room quiz**. Ask the examiner to locate the entrance using **Living & dining → Check Living & dining**. | “The Windows hub decodes video and runs pretrained person detection. We associate floor points across frames. A track must approach from outside, cross the finite line inward and stay inside. Hiding the feet or starting inside can defeat this test. Slide 2 shows a captured test incident. It has no confirmed delivery. B will change what the entrance sensors report.” |
| 02:10–03:10 | B · **Visitor → Approach door → Ring bell → Approve one visitor → Unlock door → Enter home**. Invite **Second person follows**, then **Back one step**. | “The grant covers one arrival. Who would you expect to trigger the warning? The second crossing exceeds the grant. This simulation tests authorization. It cannot tell us whether the visitor is a relative or a thief.” |
| 03:10–04:10 | B · **Door → Approach door → Knock once → Repeat impact → Damage latch → Force door open → Cross threshold**. | “Name the first warning and the first actual entry. Impacts may justify a review before anyone crosses. The damaged latch is a virtual input. A camera box alone cannot measure it.” |
| 04:10–05:00 | B · **Window → Approach window → Break glass → Cross window**. Then **Sensor → Disconnect contact → Restore contact**. | “The window event changes occupancy without a front-door entry. When the contact stops reporting we show unknown. Treating missing data as closed would hide a fault.” |
| 05:00–06:00 | B · **Results → Alert**. Try **Try 44**, **Missing**, **Restore 56**. | “Two consecutive index values at or above 45 qualify. A value of 44 breaks the pair. A missing sample leaves insufficient evidence. The original sequence takes three simulated seconds. The emulator and browser reported rendering in about 259 and 423 milliseconds on the test setup. Those are separate clocks. No person confirmed help. C will demonstrate the same persistence principle with a circuit.” |
| 06:00–07:15 | C · **Electrical lab → Restore normal load**. Show 230 V, 5 A, 50 Hz and 60°. Move **Phase lag** to 0°. | “We calculate RMS from squared samples and average instantaneous power. At sixty degrees the 1,150 VA load takes 575 W and about 996 var. At zero degrees it takes 1,150 W and zero var. Holding current constant matters. The two trace heights have different units. Four cycles at 50 Hz span 80 ms. The relay clock is separate.” |
| 07:15–08:40 | C · **Overload**, step 100 ms twice, restore. Reapply and step 500 ms. Show disabled reset. Restore, reset, then **Sag → Step 500 ms**. Restore and reset. | “Two hundred milliseconds clears without a trip. Now predict when it opens. The current timer reaches 300 ms within the longer step. Restoring the input leaves the latch set. A sag trips after 500 ms. If sag already lasted 400 ms when overload began, voltage would win in 100 ms. These are teaching values on a virtual breaker. A will show the measurements that limit our claims.” |
| 08:40–09:25 | A · **Results → CPU**, then **Night → See crossings**. | “In this archived pair sampled CPU time fell 26.8 percent while elapsed time increased. On two street scenes both methods missed ten of twenty crossings. The extra ten matched person observations improved the display only. We cannot infer household accuracy.” |
| 09:25–10:00 | A with C operating · **Electrical lab → Run entry & overload drill**. | “One synthetic entry and one virtual trip can be shown together. The entry did not cause the electrical fault. Our contribution is the decision logic and a way to examine the evidence. Next we need independently labelled home footage and physical alert delivery tests.” |

**Optional substitution for 00:40–02:10.** Only with consent to project, prepare a second local lab tab with the unchanged video and its matching analysis. Show the frozen entrance line, reveal once, seek to one event or a miss, step back 0.2 s and hide the overlay. Explain the result actually shown. A pre-revealed trial is an exploratory demonstration. Close the tab when done.

## Likely interruptions

| Examiner | Concise answer |
|---|---|
| “Why is this Electrical Engineering?” | C shows sampling, phase, energy transfer, independent definite-time timers, discrimination and manual reset. The model has no mains transducer, actuator, interrupt rating or hardware certification. |
| “What did you invent?” | A explains the integration and tested design choices. FFmpeg, ONNX Runtime and YOLOX are credited dependencies. We claim no new neural network or first-ever product. |
| “My DVR already does this.” | A agrees that modern recorders may do analytics. Our comparison is with a record-and-replay workflow. The added value here is the inspectable chain from a configured rule through coverage and response, plus the teaching lab. We have no controlled commercial superiority result. |
| “Why should I trust 50 percent recall?” | A says it is insufficient for sole protection. M missed every reference crossing in one street. Inspect scene-level errors, then test a fixed residential entrance with independent labels. |
| “Does your 15-minute test prove reliability?” | A explains that the duration fixture repeated public material to test player timing. It supplied no independent household accuracy or overnight evidence. |
| “What happens to a silent SOS with no phone?” | B explains that the hub can accept a request even when no receiver is linked. There may be no remote notification. Read the initial status and use an independent means of seeking help. Never test real dispatch here. |
| “Is this a fire detector?” | B explains the smoke index is fictional and uncalibrated. The exercise validates a threshold rule and archived software receipts only. |
| “Why does changing frequency leave four peaks?” | C points to the four-cycle window. Sample rate is 128 times the frequency. At 40 Hz the window lasts 100 ms. At 50 Hz it lasts 80 ms. |
| “What about harmonics?” | C explains that the sinusoidal model permits Q = VI sin φ. Nonlinear current would require a different power-quality analysis, appropriate sampling and calibrated channels. |
| “What fails when the laptop sleeps?” | A states that camera inference and dispatch may stop. A closed tab, a sleeping hub and a suspended phone camera are different failure modes. |

## Recovery without improvising evidence

- **No network, no authorized video or no phone.** Continue the primary sequence unchanged. Never show another household or use an unknown camera.
- **Black 3D scene.** Use the available text and decision timeline. If controls also fail, show slide 3 and label it a prior capture. Do not claim a live transition.
- **Browser or console closes.** Relaunch Open-Exam-Lab.cmd and use its new loopback link. Reset the current scenario. If the trial state was lost, say so.
- **Candidate fails.** Open the separately extracted RC1 lab. For RC1 use a single 500 ms step after a fresh overload. Its split-step log can describe only the final increment. If software is blocked, switch to slides 4–8 or the PDF report, pages 2–4. No security bypass.
- **Time lost to questions.** Skip the second perimeter path and earlier CPU comparison. Keep a complete alert example, one calculation, one latched trip and the negative result. At 09:25 go to the close.
- **Unexpected real alert.** Stop the examination exercise, keep personal evidence off the projector and follow the household’s actual response procedure.

The ten-minute schedule budgets 600 seconds. A human team must still rehearse it. See [30 worked questions](VIVA.md) and [the audit](../../FINAL_AUDIT.md).
