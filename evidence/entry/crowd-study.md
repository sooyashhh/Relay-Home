# Close-group crossing test • 27 December 2026

**The new tracker can recover some overlapping people, but it did not improve the close-crossing count on either new test site.** Do not use it for headcounts. The biggest observed weakness was the detector failing to produce strong person boxes in the Grenoble lobby.

## Event results

Each match is one reported crossing paired with one independently labelled crossing. FP means an unpaired report and FN means a missed reference crossing. Precision = matches / (matches + FP). Recall = matches / (matches + FN). A close event has another reference crossing in the same direction within 1.2 seconds, including ties. That is a timing proxy, not proof of physical overlap or identity.

| Collection | Version | Matched | FP | FN | Precision | Recall | Close matched |
|---|---|---:|---:|---:|---:|---:|---:|
| Lisbon development, 4 clips | Original | 8 | 1 | 3 | 88.9% | 72.7% | 2/4 |
| Lisbon development | Revised | 10 | 0 | 1 | 100% | 90.9% | 3/4 |
| Lisbon comparison, 8 clips | Original | 23 | 4 | 8 | 85.2% | 74.2% | 3/6 |
| Lisbon comparison | Revised | 24 | 3 | 7 | 88.9% | 77.4% | 3/6 |
| Grenoble final holdout, 5 clips | Original | 1 | 0 | 10 | 100% | 9.1% | 0/4 |
| Grenoble final holdout | Revised | 1 | 0 | 10 | 100% | 9.1% | 0/4 |

The 100% Grenoble precision represents a single correct report. A system that misses ten of eleven events is unsuitable for reliable counting. There is no negative-trial denominator or estimate of false alarms per day. Zero-crossing clips are retained. These are line-crossing metrics, not frame-level bounding box accuracy, recognition or theft verdicts.

## How the comparison was kept separate

1. Original application at 01e1613. Split pinned at b94bd3b. New Lisbon development data uses 1095 sampled frames. Six separate front and two corridor recordings supplied 2532 new test samples. No alternate view of a development recording was used in the test.
2. Candidate 9bc8c35 kept the strong threshold and used weaker detections only after an established approach. Its Lisbon test scores matched the revised row above. A separate regression check on the archived evaluation dropped from 13 to 12 of 17. That candidate was rejected. The [initial test rows](crowd-first-attempt.csv) are retained.
3. Revision ffccdf4 independently preserves strong-only associations. Reports across both hypotheses are paired one-to-one within the existing 1250 ms association lifetime. Same-path entries remain distinct. A partial detection alone can neither start an approach nor confirm an alarm. The old evaluation now has 14 of 17 matches with no extras, and old development remains 9 of 13. Those are regression checks. The new Lisbon set had already been seen by this revision.
4. Five additional INRIA Meet recordings at a different site were opened for scoring only after ffccdf4. The detector produced at least one strong person proposal on 22 of 717 sampled frames. The manual labels included a person on 627 of those frames before matching. These totals are frame occupancy diagnostics. All videos decode at 384 × 288, 25 fps. Each has one more decoded frame than XML entries, without changing the sampled counts. The run used the unshifted frame index. A possible one-frame alignment difference remains.
5. No tuning follows the final holdout. Existing 144 synthetic rows remained identical. The audited counts did not decrease for any previous scene and direction. That does not prove the same people received each match. A timing match can hide identity switches or count a delayed report as both an FP and an FN.

The original [scoring method](caviar-study.md) uses the same vertical midpoint in both directions, 5 Hz sampling, full-rate continuous manual IDs and one-to-one timing from −400 to +1600 ms. Both versions use the same raw ONNX proposals. Filtering out support boxes reproduces the original strong-only rules. No face data or label ID enters the tracker.

## Frame-level overlap diagnostic

Both versions use the same strong detections. This post-hoc check compares their common detector output with manual rectangles. It does not measure track identity or count unique people. A person visible in 20 samples contributes 20 labels.

| Collection | Samples | TP | FP | FN | Precision | Recall | Recall on overlapping labels |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lisbon development | 1095 | 552 | 251 | 393 | 68.74% | 58.41% | 61/162 (37.65%) |
| Lisbon comparison | 2532 | 3006 | 459 | 1820 | 86.75% | 62.29% | 612/1111 (55.09%) |
| Grenoble holdout | 717 | 12 | 10 | 1395 | 54.55% | 0.85% | 2/366 (0.55%) |

At 5 Hz, retain up to 12 proposals scoring at least 0.50, suppressing duplicates above 0.45 intersection over union (IoU). Match in descending confidence to the highest-IoU unused annotation at IoU ≥ 0.50 in original image coordinates. Overlap means the reference rectangle has IoU ≥ 0.10 with another reference rectangle. This indicates image overlap, not actual contact. Unlabelled bystanders can count as false positives. Differences in box conventions and frame alignment also affect scores. Weak support cannot recover a track with no strong start. No parameters were changed after this audit.

Run python scripts/crowd-box-audit.py after generating all three detection caches. Compare .relay-cache/crowd/crowd-boxes.csv with [per-clip results](crowd-boxes.csv).

## Reproduce in a development checkout

Run python scripts/caviar.py SPLIT, then .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts SPLIT and .\node_modules\.bin\tsx.cmd scripts/crowd-study.ts SPLIT for crowd-dev, crowd-test and crowd-lobby. For the two historic splits follow the earlier protocol with --regression on the two TypeScript commands. Run python scripts/crowd-audit.py to independently recount matches and compare previous scenarios. The outputs stay in .relay-cache. Use fresh footage for further evaluation.

[Development events](crowd-dev-events.csv) · [Lisbon events](crowd-test-events.csv) · [Grenoble events](crowd-lobby-events.csv) · [Lisbon inputs](crowd-inputs.sha256) · [Grenoble inputs](lobby-inputs.sha256)

Derived event times and counts from the [EC funded CAVIAR project, IST 2001 37540](https://homepages.inf.ed.ac.uk/rbf/CAVIAR/) [public recordings and manual annotations](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/). Creative Commons BY-SA as stated by the publisher. Changes include sampling, manual midpoint extraction, CPU detection and comparative scoring. Retain attribution and share alike. No video is distributed.
