# Session 3 controlled results

27 December 2026. The tables describe scripted observations. Neither measures the probability of catching a theft in a real home.

## Individual entries in 144 scripts

| Tracker | Matched of 132 | Missed | Extra | Exact scenes of 144 | Precision | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous | 117 | 15 | 24 | 105 | 83.0% | 88.6% |
| Revised | 120 | 12 | 12 | 120 | 90.9% | 90.9% |

The [baseline](tracking-baseline.csv) was recorded at 31da005 before the tracking change cf63650. The [second run](tracking-session3.csv) supplied all detections to the same 144 trials. The script checks the original actor indices in observation order at the start of the track. Each expected ID scores once. Any other event is extra. An exact scene requires no miss and no extra event. The Word export verifies input hashes and counts. These labels measure event correspondence at the line, not continuous identity through every frame.

Twelve cases with a different-size replacement stopped producing an extra crossing. Three fast approaches recovered. A hidden replacement with identical observations and a genuine gap can be indistinguishable. All twelve such replacements still triggered. All twelve actors first visible inside lacked an approach. Do not tune on these scripts or infer criminal intent.

## One alarm per scene in the separate 120-case study

| Policy | TP | FP | FN | TN | Precision | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Motion | 50 | 60 | 0 | 10 | 45.45% | 100% |
| Person | 50 | 50 | 0 | 20 | 50.00% | 100% |
| Previous gate | 31 | 10 | 19 | 60 | 75.61% | 62% |
| Revised gate | 33 | 10 | 17 | 60 | 76.74% | 66% |

See the [original method](synthetic-policy.md) and [revised CSV](policy-session3.csv). The new median and nearest-rank p95 are 1,330 ms and 1,770 ms from first simulated frame to first event on true-positive cases. Times exclude video processing, network and handset delivery. The revised run took 17.66 s wall time, 16.67 s CPU and 112,880 KiB peak process RSS on Windows Node v25.1.0 including watch setup. It processed 183.47 scripted observations per second. Video FPS and GPU usage do not apply to this study.

## Independent integration checks

- Real CPU inference found all four quadrants in a repeated still. This demonstrates capacity beyond two boxes. The H.264 fixture separately supplied a stationary public-domain person image to one decoder.
- The local recorder fixture used loopback UDP discovery, SOAP login and channel selection. Its final automated run reached video and Windows-protected save in 5.204 s. It reopened and removed the saved connection. Physical discovery on a home LAN remains pending.
- Final Chrome QR automation measured 6.290 s and 4.637 s from requesting the code through rendering, software decoding and approval using iPhone and Android user-agent profiles. These times exclude real scanning, installation, certificate issuance and network setup.
- 67 automated tests passed. DPAPI snapshot retention used non-camera test payloads. Three Windows package exits returned zero. Physical charger, overnight and locked-phone receipt checks remain open.
- The lab reference is 230 V, 5 A, 50 Hz, 60° phase difference, 1,150 VA, 575 W and PF 0.50. It operates no electrical equipment.

## Repeat

Run the commands in [TEST_RESULTS.md](../../TEST_RESULTS.md). Recreate raw files in the ignored cache. Compare them with the frozen files using the checksums in [results.json](../../deliverables/session-3/results.json). For a supervised hardware rehearsal, follow [the walkthrough](examiner.md) and record genuine footage and phone timing separately.
