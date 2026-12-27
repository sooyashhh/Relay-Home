# Close approaches and night crowds

## Frozen study design

Use [PersonPath22](https://amazon-science.github.io/tracking-dataset/personpath22.html) by Amazon Science and collaborators and the [official release](https://github.com/amazon-science/tracking-dataset) under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Noncommercial research only. Derived tables under those terms. No face models, biometric processing, identities, supplied detections or training. Source videos and annotations stay in the ignored research cache. Use the original test split. Pretraining overlap is unknown.

Selected before running Relay Home inference using scene previews, apparent size, activity, light and occlusion metadata. Use entire clips 63 (indoor queue with foreground obstructions), 158 (park and small subjects), 163 (night street) and 205 (busy street). Other previewed clips 67, 174, 178, 191 and 193 are excluded. These are public spaces. None establishes a household false alarm rate or coverage at an installed camera. Avoid counting any alternate edit of these scenes as an independent holdout.

Run python scripts/personpath.py --fetch once to request just the pinned public archive ranges, test list and amodal labels. Verify offline using python scripts/personpath.py. Select exact publisher frame indices on the 5 Hz grid, excluding any additional terminal annotation off that grid. Reuse the [night comparison](night-study.md) preprocessing, Nano CPU and directional M on DirectML with the unchanged 12-person ceiling. No tiling. Use amodal person labels except those inside vehicles, including fully hidden trajectories for crossing continuity. Exclude fully hidden labels from the separate box evaluation. Count small (height ≤48 at 416 wide), overlapping (IoU ≥0.1 with another labelled person) and publisher-tagged severe occlusion. Score one-to-one by descending score ≥0.5 with IoU ≥0.5. Unlabelled people and ignored categories can contribute extras.

Compare full-height gates both ways. Score complete continuous x=0.45 to 0.55 transits at 5 Hz by the established crossing protocol, from 400 ms early through 1,600 ms late. Include close reference pairs up to 1,200 ms apart. Timing matches do not establish identity. Never tune to the measured outcomes.

Hypothesis from geometry. A box partially below the image has a clamped foot at y=1. The half-open polygon check excludes that row even if the owner selected the entire image height. In replay only, compare the original with a single change moving such points one machine epsilon inside the frame. Do not extrapolate below the camera, change confidence, dwell or extend a zone that stops above the edge. Require all 172 original timelines across 43 earlier views to match archived measurements. Reject any scene-direction-model loss of a previously matched reference or increase in extras. Require a gain on the new scenes before considering production and further review of the risks of truncated boxes.

## Results after freeze 243a546

Use **Full height** in the shared camera controls to put a vertical line through the middle of the view. The shaded half is the protected side. **Flip direction** mirrors both the arrow and the zone. Tap **Full height** again to return to the prior geometry, or **Reset** for the standard doorway. Arming and the PIN remain separate. Use this preset only where that entire half of the view is appropriate. A cropped image cannot establish where a foot is outside the frame.

On the 67 new directional references the tested Nano change recovered four matches and removed one extra, retaining every existing Nano match and adding no extras in any scene-direction. The wide M experiment lost one match and added an extra rightward at the MOT20-03 stadium. Reject that change for M. The live camera wrapper applies bottom-edge inclusion only to Nano in the explicit preset. The production calculation matched the chosen path on all 188 scene-direction-model comparisons. All 47 views are now regression material. Existing detector choice, custom shapes, default gate and dwell remain unchanged.

| Measured path | Matched | Extra | Missed | Precision | Recall | Close matches |
|---|---:|---:|---:|---:|---:|---:|
| Nano, original geometry | 33 | 10 | 34 | 76.7% | 49.3% | 25/50 |
| Nano, full height with clipped feet | 37 | 9 | 30 | 80.4% | 55.2% | 26/50 |
| M, original rule retained | 35 | 9 | 32 | 79.5% | 52.2% | 25/50 |

| Site | Nano matched / extra / missed | M matched / extra / missed |
|---|---:|---:|
| 63 indoor queue | 6 / 0 / 3 | 3 / 0 / 6 |
| 158 park | 10 / 0 / 2 | 11 / 0 / 1 |
| 163 night street | 13 / 9 / 15 | 8 / 1 / 20 |
| 205 street | 8 / 0 / 10 | 13 / 8 / 5 |

The night street did not improve. At box level Nano had 2,533 matches, 113 extras and 7,107 misses. M had 3,298, 150 and 6,342 respectively. Of 6,306 small labels only 512 matched Nano and 1,225 matched M. Of 6,299 overlapping boxes only 1,807 and 2,236 matched. Of 164 tagged severe occlusions just one matched Nano and none matched M. Counts can include people outside the model's 12-box limit. An arrival alert is not an accurate count of everyone entering.

Run the following after restoring the pinned review model, prior study caches and the four selected inputs. The adapter index here was verified as the RTX 4050 via DXGI and the inference process via nvidia-smi. The HTTPS check uses an isolated replay database and the existing camera test fixtures.

```powershell
.\node_modules\.bin\tsx.cmd scripts/night-study.ts 0 --personpath
.\node_modules\.bin\tsx.cmd scripts/motion-score.ts --personpath
python scripts/personpath-audit.py
npm.cmd run test:phone -- --coverage --personpath
```

The [event table](personpath-events.csv) includes both research paths. The original columns are the retained M result and the edge columns are the selected Nano result for full-height geometry. The audit lists the rejected M regression explicitly. Historical rows retain the respective [CAVIAR](review-study.md), [MOT17](night-study.md) and [MOT20](motion-study.md) credits and terms. The [box table](personpath-boxes.csv) is independent of the gate choice. Only aggregate measurements and event times are shared.

The CPU integration replay uploaded the 75 selected frames of 63 over loopback HTTPS after a stationary warmup. Four inward events were recorded, with no feed or analysis fault. Requests were paced after each reply, so this checks the upload, arming, model, tracker and incident path. It does not give a second independent accuracy score or prove physical phone performance. This test enabled neither family matching nor snapshots.
