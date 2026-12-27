# Association under heavy occlusion

## Frozen before measurement

Use the [MOTChallenge MOT20 archive](https://motchallenge.net/data/MOT20/) by the MOTChallenge team and contributors for academic evaluation under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Derived aggregate tables under the same terms. Both named scenes are new to this project. No pretraining claim. Use only 01 (indoor station) and 03 (elevated night stadium exit), full raw 25 fps training previews and active pedestrian labels, skipping other angles and sequences from those sites. No supplied detections, private footage, training or redistributed images. Use every fifth frame at 416×234 or 416×312. Count crossing and box metrics by the [night protocol](night-study.md). Other labelled classes are excluded from reference counts. This can penalize real people outside the benchmark class.

Hypothesis from a synthetic replacement case. A stationary person disappears on one side and another appears on the opposite side. The normalized step passes the normal cost cutoff despite spanning multiple distant body heights. Test one fixed upper bound. Reject a proposed association when pixel displacement exceeds the larger apparent person height times (0.25 + 4 × elapsed seconds). The allowance for jitter and speed is a heuristic, not an estimated physical speed. Keep the old behavior for missing heights. Do not change dwell, detector weights, timing, crossing definition, support or thresholds. Compare independently against the same detector with the original tracker, both Nano and M.

Recompute both directions for all 39 CAVIAR recordings, both MOT17 recordings and both untouched MOT20 recordings. Verify every original cached timeline against archived evidence on the 41 known recordings. Compare matched reference indices, extras and close counts. No shipping a model path that loses a reference or increases extras in any direction. Look for genuine gains on fresh data. No tuning after scoring.

## Outcome after freeze 4a3913e

Reject the bound for both live paths. One synthetic false entry disappeared but so did real reference matches. Both models retained their CAVIAR matches, yet each dropped two night-street references. Across the new station and stadium views the original Nano had 18 correct / 26 extra / 58 missed and M had 27 / 23 / 49. The experimental limit reduced them to 11 / 13 / 65 and 12 / 19 / 64 respectively.

| Scene and model | Original correct / extra / missed | Precision / recall | Bounded correct / extra / missed | Precision / recall | Original → bounded close matches |
|---|---|---|---|---|---|
| Indoor 01 Nano | 7 / 1 / 9 | 87.5% / 43.8% | 5 / 1 / 11 | 83.3% / 31.3% | 2 → 2 of 9 |
| Indoor 01 M | 5 / 0 / 11 | 100% / 31.3% | 3 / 0 / 13 | 100% / 18.8% | 2 → 1 of 9 |
| Night 03 Nano | 11 / 25 / 49 | 30.6% / 18.3% | 6 / 12 / 54 | 33.3% / 10.0% | 4 → 2 of 40 |
| Night 03 M | 22 / 23 / 38 | 48.9% / 36.7% | 9 / 19 / 51 | 32.1% / 15.0% | 14 → 7 of 40 |

Even the better stadium detector matched only 4,264 of 60,403 small boxes and 2,110 of 47,783 overlapping boxes. Only 76 of 19,972 low-visibility labels matched M vs 96 with Nano. The 12-person ceiling is a significant confounder. Crowded public sites cannot establish household false alarm rates.

Run python scripts/review-inputs.py --motion then .\node_modules\.bin\tsx.cmd scripts/night-study.ts 0 --motion, .\node_modules\.bin\tsx.cmd scripts/motion-score.ts and python scripts/night-audit.py --motion. Older study caches are required. Observed 86 + 481 samples, confirmed RTX 4050 process. The scorer requires exact agreement on all 164 earlier scene-direction-model timelines. The independent Python audit verified both event counts for all 172 comparisons. See motion-events.csv and motion-boxes.csv. Both MOT20 clips are now regression data.
