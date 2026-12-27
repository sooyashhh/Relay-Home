# Directional detection review · 27 December 2026

Frozen at 0a2fd34 before scoring. [CAVIAR](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/) recordings and original annotations, EC project IST 2001 37540, CC BY-SA per the source terms. Attribution also applies to derived annotation times. No clips or model binaries are shipped. The eight new videos are previously unused by this project, four per site, excluding paired views of previous sequences. The sites themselves are familiar. No guarantee about pretraining overlap. Treat these clips as regression data from now on.

## Crossings

Both directions of the same midpoint line. Match each labelled crossing once, from 400 ms early through 1,600 ms late. Counts are correct / extra / missed, followed by precision and recall. A dash means there were no predictions. Rates are descriptive on these small samples.

| Split | CPU Nano | DirectML YOLOX-M |
|---|---|---|
| Previous Grenoble (11 clips) | 1 / 0 / 19 · 100% / 5% | 8 / 0 / 12 · 100% / 40% |
| New Grenoble (4 clips) | 0 / 0 / 12 · — / 0% | 7 / 0 / 5 · 100% / 58.3% |
| New Lisbon (4 clips) | 17 / 0 / 7 · 100% / 70.8% | 19 / 0 / 5 · 100% / 79.2% |
| All eight new | 17 / 0 / 19 · 100% / 47.2% | 26 / 0 / 10 · 100% / 72.2% |
| All 39 including development | 75 / 3 / 53 · 96.2% / 58.6% | 94 / 2 / 34 · 97.9% / 73.4% |

M retained all 75 matched reference events with no extra false positives in any scene-direction. Timing matches do not establish identity continuity. New close events (another crossing in the same direction within 1.2 s) improved only from 7/15 to 8/15, with both close Grenoble events still missed. S alone regressed in four scene-directions. Requiring dual agreement during Nano silence brought no gain. Both alternatives remain experimental.

## Person boxes and limitations

At score ≥0.50 and IoU ≥0.50 on new recordings, greedy matching in descending confidence order gives the following. Small means height ≤48 source pixels. Overlap means two reference rectangles with IoU ≥0.10, a proxy rather than an occlusion label.

| Site | Detector | Correct / extra / missed | Precision / recall | Small | Overlapping |
|---|---|---|---|---|---|
| Grenoble | Nano | 107 / 11 / 1255 | 90.7% / 7.9% | 81/1290 | 1/48 |
| Grenoble | M | 345 / 243 / 1017 | 58.7% / 25.3% | 280/1290 | 13/48 |
| Lisbon | Nano | 744 / 177 / 1341 | 80.8% / 35.7% | 143/899 | 155/505 |
| Lisbon | M | 1197 / 451 / 888 | 72.6% / 57.4% | 298/899 | 285/505 |

The cost in unmatched boxes rules out a general replacement for presence, fall or family logic. Missing far subjects, crowd separation and real night performance remain open. Frame precision cannot be substituted for alert precision.

## Reproduction

Restore the existing CAVIAR, crowd and detector-check caches from the corresponding studies. Run python scripts/review-inputs.py, then node_modules\.bin\tsx.cmd scripts/review-inference.ts 0, node_modules\.bin\tsx.cmd scripts/review-score.ts and python scripts/review-audit.py. Adapter 0 was the RTX 4050 here. Outputs under .relay-cache/review correspond to review-crossings.csv, review-regressions.csv and review-boxes.csv. The Python audit independently checks event counts and all 62 historical Nano timelines. See review-inputs.sha256 for source pins.

9,205 samples at 5 Hz, 416-pixel letterbox, bilinear resize to 640 for the [pinned official YOLOX models](https://github.com/Megvii-BaseDetection/YOLOX/releases/tag/0.1.1rc0), original Nano proposals cached for 31 clips and fresh CPU inference on eight. Nano uses the established supporting boxes. S and M use strong detections only. Same tracker and unchanged crossing thresholds. [ONNX Runtime DirectML](https://onnxruntime.ai/docs/execution-providers/DirectML-ExecutionProvider.html) was checked for each run, with the process confirmed on the RTX 4050 by nvidia-smi. S cold 1,711 ms, warm median/p95 15.1/24.4 ms. M cold 1,032 ms, warm 24.9/37.9 ms. Includes graph execution, output and box decoding, excludes input construction, video decoding, other models and alerts. No throughput or battery claim for a household installation.

## Run the optional directional integration on a development hub

Use the pinned inputs above and the normal offline CCTV prerequisites. Verify the adapter index with python scripts/review-adapters.py. The commands below use the tested index in a disposable PowerShell session at the repository root. They contact only test fixtures. Close the shell afterwards to clear the overrides.

```powershell
$env:RELAY_PERSON_PROVIDER = "dml:0"
$env:RELAY_DIRECTIONAL_MODELS = (Resolve-Path .relay-cache/review).Path
$env:RELAY_REQUIRE_M = "1"
$env:RELAY_CCTV_REQUIRE_DML = "1"
$env:RELAY_CCTV_UNATTENDED = "1"
$env:RELAY_CCTV_SECONDS = "120"
npm.cmd run test:phone
.\Test-CCTV.cmd -Offline
.\node_modules\.bin\tsx.cmd scripts/cctv-check.ts --grenoble-only
```

The first two variables select the model in the Windows worker. The remaining variables are test controls. The standard installation retains CPU Nano. For the optional path, only a local verified M file is used. Bad or unavailable weights or a GPU failure leave Nano available. The tracker discards partial paths on model changes. Presence, falls and family matching still use the baseline pipeline. The two Grenoble replays check known positive channels for incident linkage after H.264 transcoding. They loop without source timestamp alignment and cannot establish precision or recall.
