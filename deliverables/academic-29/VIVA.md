# Relay Home | Viva questions and worked answers

**Opening statement.** Relay Home combines local camera analysis, a household response interface and a virtual electrical protection lab. My demonstration separates what was measured on replay, what the examiner changes in simulation and what still needs a field trial. I will show what happens when a signal disappears as well as when a rule trips.

Use the [ten-minute guide](../report/examiner-10-min.md) for the sequence. For a short defence pick 2, 5, 9, 15, 19, 24 and 30. Invite a prediction before touching each control.

## Electrical Engineering

**1. Why is this an electrical project?** Both monitoring paths turn sampled signals into decisions with state, timing and a defined response to missing information. The electrical section implements waveform sampling, RMS and power calculation, independent protection timers, trip priority and a latch. The security path uses temporal confirmation and coverage checks. The live hub accepts camera input. The offline lab uses simulated or recorded inputs. No mains circuit is actuated.

**2. How do you derive the opening readings?** For a sinusoidal single-phase example at 230 V RMS and 5 A RMS, apparent power S = VI = 1,150 VA. At 60° lag, PF = cos 60° = 0.5, active power P = S cos φ = 575 W and reactive power Q = S sin φ ≈ 995.9 var. P² + Q² = S² to rounding. At 0° the current is unchanged, P becomes 1,150 W and Q vanishes. Slide Phase lag to zero to verify.

**3. How can you check power independently?** Average v[n]i[n] over complete cycles. For RMS take the square root of the mean squared samples of each signal. Multiplying the two RMS values gives VA. The negative part of instantaneous power for a lagging load represents energy returned to the source. Separate plot scales mean equal trace heights do not imply equal magnitudes.

**4. Why 128 samples per cycle?** At 50 Hz the model generates 6,400 samples per simulated second, 512 samples over four cycles or 80 ms. The waveforms are ideal and synchronized. This tests calculations on a known input. Real sensors would require calibration, sampling-clock checks, bandwidth limits and uncertainty analysis. This experiment says nothing about sensor accuracy or harmonic performance.

**5. Where does the breaker trip at the exact boundary?** The virtual voltage rule is strictly below 190 V or above 255 V for 500 ms. The overcurrent rule is strictly above 10 A for 300 ms. At exactly 190 V, 255 V or 10 A the respective fault is absent. These are teaching settings. They are unsuitable as protection settings for an installation.

**6. Why does a short fault disappear?** Apply Overload and step 100 ms twice. The current timer reaches 200 ms. Restoring normal load before the third step clears the pending fault. Reapply and step 500 ms. The trip occurs 300 ms into that interval. The display step and the trip instant can differ.

**7. What happens if two faults overlap?** After 400 ms of sag, the voltage timer has 100 ms left. Starting an overload then gives the current timer a 300 ms deadline. Voltage wins. If both deadlines coincide, current wins deterministically. Comparing time remaining avoids letting code order select the first trip.

**8. Why latch a trip?** Returning to a normal input should not silently erase a trip. Try Reset breaker during the overload, restore the normal load and then reset deliberately. The displayed readings describe applied test inputs. They do not prove current is flowing through an open physical breaker.

**9. What is the effect of improving power factor at constant useful power?** With 575 W and 230 V fixed, the ideal current falls from 5 A at PF 0.5 to 2.5 A at unity. For the same resistance the I²R loss would become one quarter. The lab slider alone holds current fixed, so its first experiment answers a different question. At zero VA, P/S is undefined.

## Intrusion detection and evidence

**10. What exactly triggers an entry?** The tracker estimates a floor point near the bottom centre of each person observation. It checks an outside approach, an inward intersection with the configured segment and sustained presence inside the protected area. The Nano rule uses 180 ms of outside qualification, at least 220 ms inside and a confirming score of at least 0.5. Frame sampling can delay confirmation. Reverse movement and an isolated box are insufficient.

**11. Why not alarm on every person?** A visitor on the pavement and a resident entering have different trajectories and authorization context. Movement, authorization, identity and intent are separate claims. In the 3D exercise approve one visitor, then select Second person follows. The second entry exceeds the simulated grant. This is a rule demonstration, not evidence of theft.

**12. What happens when two people overlap?** Association uses position and movement to link observations over time. If the detector outputs only one box, association cannot reliably reconstruct the hidden person. Tentative markers can show uncertainty. They cannot grant access, establish identity or independently add an alarm. Report merged detections, lost tracks and wrong links separately.

**13. Does the camera detect broken glass or a damaged latch?** In the interactive exercise those are explicit virtual sensor inputs. Show a knock, latch damage, forced opening and crossing separately. Disconnect the virtual window contact and point to Unknown. A real contact, vibration sensor or calibrated detector would require separate validation.

**14. Can face recognition establish that a person is safe?** A match is evidence about an enrolled appearance under particular conditions. It cannot prove consent or intention. Screen replays, photographs, low light and occlusion can cause errors. Liveness checks reduce some risks. No anti-spoofing guarantee or household accuracy is claimed. The recorded entrance study does not identify people.

**15. Why can more detections leave alarm recall unchanged?** On two night streets, the enhanced M display matched 2,398 of 6,125 labelled observations, ten more than the original M display. It had 468 extras and 3,727 misses. Precision was 83.67% and recall 39.15%. The extra markers were explicitly excluded from the crossing rule. A multi-frame event needs directional and temporal evidence. See [the study](../../evidence/entry/low-light.md).

**16. How do you calculate event precision and recall?** For those two streets, Nano matched 10 of 20 crossings with nine extras. Precision = 10/19 = 52.63%. Recall = 10/20 = 50%. M matched 10 of 20 with eleven extras. Precision = 10/21 = 47.62% and recall = 50%. Both missed ten. These are event totals across both directions. The two other scenes and the box-level experiment have different denominators.

**17. How will you test a home honestly?** Obtain consent, reserve a fixed continuous recording and write independent inward crossing times before revealing predictions. Freeze the line, zone and direction. Keep duplicate times for simultaneous people. Report lighting, occlusions and empty intervals. Record any subsequent changes as exploratory. See the [blank worksheet](residential-evaluation.md).

**18. How do you score an ambiguous alarm?** For local review, each reference time accepts one unused event from 0.4 s early to 1.6 s late, inclusive. Earlier unmatched events are extras. Unmatched labels are misses. For entries at 5 and 5 seconds with one event at 5.6, there is one hit and one miss. A reviewed negative uses “none”. Blank labels mean unscored. Recall is undefined without reference positives.

## Emergency response and security

**19. How do a threshold, missing sample and receipt interact?** Open Results → Alert. The archived readings are 23, 33, 45 and 56 one simulated second apart. The consecutive high readings confirm the warning after three simulated seconds. Change 56 to 44 or remove the final sample. No qualifying pair remains. The third reading of 45 already counts at equality. The automated test also checks a final 45. The controls offer 56, 44 and Missing. A changed experiment cannot inherit a device receipt.

**20. Can you quote the emergency response time?** The archived Android emulator and browser round trips were approximately 259 ms and 423 ms. They come from the original drill. Simulated detection time, measured receipt delay and human response use different clocks. Adding them into one field performance claim would be invalid. A receipt confirms a software event, not that a person acted on it.

**21. How does QR approval resist an accidental connection?** First establish trusted HTTPS. The hub issues a short-lived, single-use invitation. Compare both numbers before explicit laptop approval. A copied invitation alone should not authorize the requester. Revoke the browser if a device is lost. A revocation cannot recall content already seen.

**22. Why can first-time Wi-Fi setup need a certificate?** A private hub cannot assume the phone already trusts its local address. The direct route requires a verified trust relationship before browser camera access. Scan only after checking trust. A trusted managed endpoint can avoid the manual local step where available. Never ignore a certificate error for a demonstration.

**23. What information stays private?** The offline lab serves a fixed local interface with no incident submission route. The selected video stays local. Its analysis file contains observations and hashes and is sensitive. An apparent match between video and report helps detect accidental substitution. It does not prove authorship. Never project real pairing codes, PINs or identifiable evidence without permission.

## Implementation, validation and limits

**24. How do you keep overlays truthful under load?** Associate a preview with the exact frame analyzed. Use a bounded shared wait when a newer result is in flight and the previous one is near expiry. Recheck freshness after encoding. A stale result must lose its overlay. A 500 ms preview limit is a freshness criterion, not an end-to-end emergency latency guarantee.

**25. Did CPU efficiency improve?** In the archived native pair sampled CPU time fell from 160.09 to 117.19 CPU-seconds, about 26.8%. Total sampled elapsed time rose from 97.742 to 106.525 seconds. Different processes can consume CPU simultaneously. One pair does not predict battery life or maximum camera count. See [the full comparison](../../evidence/entry/preview-stress.md).

**26. Did GPU acceleration solve all reliability problems?** No. The isolated 30-minute test passed. Another test with competing work showed a 16.462 s gap between observations. The host and application were both under load. The [controlled workload result](../../evidence/entry/concurrent-rc.md) covers a specific encoder and two streams. Sampling cannot exclude all brief outages or prove overnight reliability.

**27. Why retain CPU inference?** It keeps the candidate usable on laptops without the tested GPU configuration. The research path uses a separately provisioned model and verified adapter. A larger detector may cost more compute and still produce extra crossings. Compare accuracy, timeliness and power separately.

**28. Why run a local hub when the interface is mobile?** A Windows process can maintain camera sessions independently of the homeowner tab. The shared PWA avoids duplicating the interface across phones. A sleeping laptop, failed network or suspended phone camera can still interrupt coverage. The native Android receiver is a separate delivery route.

**29. What was built by the team?** The integration, source supervision, overlay matching, temporal association, entry logic, incident handling, protection model, study protocols and examiner controls. Third-party components supply decoding, pretrained inference and rendering. Credit them using the [notices](../../THIRD_PARTY_NOTICES.md). Do not claim to have trained the detectors.

**30. Which result would most change the conclusion?** A consented, independently labelled residential sequence containing arrivals, pass-bys, negative intervals and close entries. Publish aggregate counts only with permission. A poor result should narrow claims and guide a separate experiment. Paired phone delivery and physical recovery during power or network loss remain separate acceptance checks.
