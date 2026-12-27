# Fixed cross-site night protocol · 27 Dec 2026

For noncommercial academic evaluation only. [MOTChallenge MOT17](https://motchallenge.net/data/MOT17/) by the MOTChallenge team, Technical University of Munich and collaborators. See [Milan et al.](https://arxiv.org/abs/1603.00831) for the annotation format. [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) covers the recordings, annotations and derived study tables. Adaptations here are aggregate measurements, with rescaling and temporal sampling. No video, raw labels, weights or personal identifiers in Git.

## Selection before inference

Use the entire official raw MP4s for MOT17-04-DPM, an elevated pedestrian street at night, and MOT17-09-DPM, a second low-angle street view. The latter is a separate comparison, with no lighting assumption. No third-party source listed for either. Exclude MOT17-02 because it lists additional external provenance. No supplied detector boxes. Both selected recordings are new to this project. They are training-split clips for access to annotations. Model pretraining overlap is unknown. MOT16 aliases and DPM, FRCNN and SDP variants count as the same sequence. Neither is in the prior CAVIAR sites, Hannover photographs or Venice preview. Freeze both after this study. No threshold tuning or selecting good intervals.

## Comparison

Use every sixth frame starting at index zero, 5 Hz. Decode 960×540 video to the same 416×234 top-left-padded hub input. Test CPU Nano with existing weak support, pinned RTX 4050 DirectML M and one experimental M variant. For that variant augment the unchanged M detections with two 234×234 square crops at horizontal offsets 0 and 182 on the same input, each resized directly to 640. Invert crop geometry. Drop boxes cut by an interior crop edge. Assign crop centers to the nearest half, keep full-view detections first, add score ≥0.50 proposals by descending score under the existing 0.45 IoU suppression rule. Limit candidate tracking to 32 observations, compared with 12 normally. No change to shipped defaults. Compare inference time including input preparation, excluding video decoding, with first sample separate.

* Use active pedestrian class 1 only, including truncated and obscured boxes. Map one-based coordinates to the hub plane. Match score ≥0.50 greedily to unmatched labels at IoU ≥0.50. Count unmatched predictions as extras, including those on excluded classes. Report small (≤48 pixels tall at hub resolution), overlapping (reference IoU ≥0.10), and reduced visibility (<0.50, including image clipping) subsets separately. This is a project diagnostic, not an official MOT score. The earlier CAVIAR small threshold was in source pixels.
* Use full-rate 30 Hz trajectories crossing 45–55% of frame width, same two directions and midpoint gate. Match once from 400 ms early through 1,600 ms late, nearest under maximum cardinality. Close means another reference within 1,200 ms in the same direction. Report correct, extra and missed events by direction and count lost matches relative to each baseline. No identity claim.
* A promotion needs all historical matches, no additional per-direction false events, and actual improvements on independent data. Reject new regressions even when aggregate recall increases. Keep historical evidence immutable. Re-evaluate the full candidate on earlier scenes before any promotion. A failed candidate stays development-only.

## Results after protocol freeze 2bfc6fc

| Scene and method | Correct / extra / missed crossings | Crossing precision / recall | Box precision / recall | Small hits | Overlap hits | Low visibility hits |
|---|---|---|---|---|---|---|
| Night 04 Nano | 3 / 6 / 4 | 33.3% / 42.9% | 94.6% / 21.3% | 861 / 6660 | 334 / 4016 | 27 / 3090 |
| Night 04 M | 3 / 8 / 4 | 27.3% / 42.9% | 94.8% / 24.8% | 1088 / 6660 | 446 / 4016 | 31 / 3090 |
| Night 04 crops | 5 / 7 / 2 | 41.7% / 71.4% | 92.8% / 39.9% | 2250 / 6660 | 1022 / 4016 | 112 / 3090 |
| Street 09 Nano | 10 / 0 / 3 | 100% / 76.9% | 94.7% / 54.4% | 55 / 218 | 302 / 640 | 71 / 366 |
| Street 09 M | 11 / 0 / 2 | 100% / 84.6% | 85.0% / 69.5% | 133 / 218 | 409 / 640 | 121 / 366 |
| Street 09 crops | 10 / 0 / 3 | 100% / 76.9% | 78.1% / 70.4% | 136 / 218 | 416 / 640 | 127 / 366 |

Reject the crop variant for deployment. It lost one M crossing in the rightward close group on 09 (7/10 close vs 8/10 across both directions). On 04 there were no close references under this definition. It lost one Nano reference there and added three rightward extras versus Nano. M itself lost two Nano references on 04. Dense street timings are a severe stress case. An unmatched event may be early, late, repeated, a shorter trajectory or a false track. This does not establish false alarms per household hour.

Run python scripts/review-inputs.py --night then .\node_modules\.bin\tsx.cmd scripts/night-study.ts 0 and python scripts/night-audit.py. Use --score instead of 0 for cached detections. GPU process confirmed on RTX 4050, Nano on CPU. The crop time includes the shared full pass. First sample on the second clip is already warm. See night-events.csv, night-boxes.csv and night-latency.csv. All three previous review CSVs reproduced byte for byte. These two clips are now regression-only.
