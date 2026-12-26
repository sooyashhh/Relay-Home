# AI-Based Smart Home Security and Emergency Monitoring Using Household Routine Learning and Virtual Sensor Simulation

Working outline for the final-year Electrical Engineering report. Institutional formatting, student and guide details, approvals, signatures and submission date are pending. This file is an outline for the editable report.

## 1. Question and scope

Can a learned household profile distinguish unusual returns from ordinary variation more accurately than a fixed clock rule? How much simulated observation time precedes a rule decision, and how quickly does a foreground client acknowledge the alert? Separate these questions throughout the report.

Explain the benefits of controlled software experiments and repeatable paired trials. Define the boundaries of the simulation, the absence of physical sensors and the restriction to fictional contacts.

## 2. Related work

Review published studies on household activity modelling, personalized anomaly detection, explainable logistic regression and synthetic-to-real transfer. Verify each citation against its primary source before inclusion.

## 3. System design

Follow a recorded observation from the seeded simulator through the measured fields, conventional rules, entry classifier, MongoDB run storage, authenticated Socket.IO connection and resident screens. Describe viewer and examiner roles, short-lived pairing and cached replay. Include [the observed trace](../../evidence/web-trace.png).

## 4. Virtual apartment and electrical model

Describe the apartment coordinates, passage and doorway checks, separate weekday and weekend schedules and room occupancy. Explain the shared overhead renderer and native overlays. Use [the examiner calculation](../../evidence/examiner-calculation.png) to derive the 230 V, 5 A, unity power factor example. Document nominal resistances, branch currents, loss of supply, missing observations and the limits of the virtual fault flag.

## 5. Behaviour experiment

Follow [the reproducible protocol](../../ml/README.md). Include the feature allowlist, calibration period, household split, decision cutoffs, causal replay, parity test, excluded trials and feature ablation. Explain signed contributions on the log-odds scale and distinguish a routine review from a rule-based emergency.

## 6. Verification and results

Use [the generated tables](preliminary-results.md). Recompute every benchmark value before freezing results. Inspect false positives and misses in [the Engineering view](../../evidence/benchmark.png). Keep synthetic detection time separate from measured round trips. Describe the host, Android emulator, browser and connection mode. Document any missing responses and the small-sample limitations.

## 7. Limits and future work

Discuss household scheduling assumptions, noise, overlapping labels, the effects of sensor dropout, selection of eligible windows, and untested transfer to physical homes. Identify any physical phone, network outage, synchronization and clean-machine tests still pending at submission. Include future validation options without claiming hardware or clinical results.

## Appendices

Include the scenario matrix, locked environment, local installation, reproducibility commands, consent and simulation boundaries, acceptance evidence and demonstration script.
