# Should Relay Home switch person detectors?

**Keep Nano for this build.** Tiny found more labelled people at a new site, but it lost one previously matched crossing in each of [three scene and direction checks](detector-regressions.csv). Neither detector reliably tracked small groups in the Grenoble lobby.

## Same tracker, different detector

The comparison was frozen at 0b98ab9. Both [official YOLOX models](https://github.com/Megvii-BaseDetection/YOLOX/releases/tag/0.1.1rc0) used the same 416 square input, unnormalised BGR pixels, CPU execution and [two-path tracker and crossing rules](crowd-study.md). The weights were the only planned inference change. There was no threshold search. The first 25 recordings below were already known. The final six recordings were new, filmed at a known site. No detector was trained on these data by this project.

| Recorded set | Nano TP / FP / FN | Tiny TP / FP / FN | Nano precision / recall | Tiny precision / recall |
|---|---:|---:|---:|---:|
| Original development | 9 / 0 / 4 | 9 / 0 / 4 | 100% / 69.2% | 100% / 69.2% |
| Original evaluation | 14 / 0 / 3 | 14 / 0 / 3 | 100% / 82.4% | 100% / 82.4% |
| Lisbon group development | 10 / 0 / 1 | 10 / 0 / 1 | 100% / 90.9% | 100% / 90.9% |
| Lisbon comparison | 24 / 3 / 7 | 23 / 3 / 8 | 88.9% / 77.4% | 88.5% / 74.2% |
| Grenoble Meet | 1 / 0 / 10 | 1 / 0 / 10 | 100% / 9.1% | 100% / 9.1% |
| Six additional Grenoble clips | 0 / 0 / 9 | 1 / 0 / 8 | undefined / 0% | 100% / 11.1% |

Each model processed 7,262 samples from 31 recordings. The six additional clips are Walk1–3, Fight_RunAway1–2 and Fight_Chase. Only virtual midpoint crossings were scored. They contain no close same-direction pairs under this definition. Each MPEG had one more decoded frame than XML entries. Only Walk2 sampled its extra final frame. It was excluded without shifting the other timestamps. The one-report precision figures provide very little evidence. No reported crossing means undefined precision. The [per-direction times](detector-events.csv) and [aggregated measurements](detector-counts.csv) include errors and elapsed time. Times include decoding and startup during concurrent tests, so they cannot establish live throughput.

## Independent site with manual occlusion labels

At f184281 the sample and methods were fixed before scoring. Four images from each of ten View 1 left sequences were taken at zero-based indices floor(k × sequence length / 5) for k from 1 through 4. The 40 images contained 471 labelled boxes. The sparse sample measures individual frames only.

| Detector | TP | FP | FN | Precision | Recall | Overlap matches | Occluded matches |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nano in this release | 144 | 37 | 327 | 79.56% | 30.57% | 80 / 227 | 41 / 195 |
| Tiny experiment | 182 | 32 | 289 | 85.05% | 38.64% | 94 / 227 | 60 / 195 |

Strong boxes at confidence ≥ 0.50 are matched in descending confidence, one-to-one at IoU ≥ 0.50. Overlap means reference box IoU ≥ 0.10 with another annotation. Occluded means a positive occlusion field from the dataset. These subsets can intersect. All manual boxes are included because the category flags are ambiguous. Full-body labels can include body regions the camera cannot see. These are per-frame detections, not separate visitors or alerts. [Individual counts and input hashes](hannover-boxes.csv).

## Reproduction and provenance

From the Windows development checkout, run python scripts/detector-study.py and python scripts/detector-audit.py. For noncommercial research with Pillow installed, run python scripts/hannover-check.py followed by python scripts/hannover-score.py. These use local Node dependencies, FFmpeg and Python 3.10+. HTTPS range support is required for the 40 PNGs. The full 11 GB archive is unnecessary. Compare outputs in .relay-cache/detector-check and .relay-cache/icsens. Per-frame images, labels, alternate weights and identities stay outside the package and Git.

- [EC funded CAVIAR project, IST 2001 37540](https://homepages.inf.ed.ac.uk/rbf/CAVIAR/), [recordings and labels](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/), CC BY-SA. Sampled and scored virtual midpoint crossings. Keep attribution and share alike. [Six new input pairs](detector-inputs.sha256).
- Uyen Nguyen (2020), [i.c.sens Multi-view pedestrian tracking dataset](https://doi.org/10.25835/0082741), LUIS, [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/). [Dataset and documentation](https://data.uni-hannover.de/dataset/multi-view-pedestrian-tracking). Images sampled and resized, manual annotations converted to counts. Noncommercial evaluation only.
