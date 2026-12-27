# How well did the gate detect people walking together?

On four held-out videos, Relay Home matched **13 of 17** annotated crossings. It missed four and produced no unmatched alerts on these clips. For example, three people crossed close together in ThreePastShop2front between 23.52 and 23.92 seconds. The detector and tracker reported a single crossing at 24.4 seconds. **Do not use the alert count as a headcount.** Position the camera where people approach separately and both sides of the line are visible.

## Results

Each row compares alerts with reference crossings. An extra is an unmatched alert. Recall is matches divided by reference events. Times are nearest-rank delays in the recording, measured from the reference midpoint to the matched alert. They exclude network, inference runtime and notification delivery.

| Split | Input at 5 Hz | Matches | Misses | Extras | Recall | Median | p95 |
|---|---|---:|---:|---:|---:|---:|---:|
| Development | Manual boxes | 13 | 0 | 1 | 100% | 800 ms | 920 ms |
| Development | Full video | 9 | 4 | 0 | 69.2% | 760 ms | 1000 ms |
| Development | Centre crop | 7 | 6 | 0 | 53.8% | 920 ms | 1480 ms |
| Held out | Manual boxes | 17 | 0 | 0 | 100% | 880 ms | 1080 ms |
| Held out | Full video | 13 | 4 | 0 | 76.5% | 920 ms | 1280 ms |

Held-out full-video precision was 13/13 on this small set. Three misses came from ThreePastShop2front and one from TwoEnterShop2front. The manual-box comparison shows that when supplied with annotated positions, the same tracker could count all 17 events. It does not establish the cause of every miss. Timing alone can match the wrong person in a group. We did not measure identity, criminal intent, phone receipt or a false-positive rate per hour.

## Protocol frozen at 8f8fdbd

- The [EC funded CAVIAR project, IST 2001 37540](https://homepages.inf.ed.ac.uk/rbf/CAVIAR/) provides [recordings and hand-labelled boxes](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/) under Creative Commons BY-SA. Derived event tables here retain that attribution and share-alike terms. Changes include sampling, midpoint extraction, detection and timing comparison. No images are distributed here.
- Use Lisbon front views of ThreePastShop, TwoEnterShop, EnterExitCrossingPaths and OneStopMoveNoEnter. Version 1 supplied the development split and version 2 was held out until the code and scoring method were fixed. These are distinct recordings of the same setting and may share actors. The development-only centred 192 × 144 crop reduced coverage and was rejected.
- The virtual gate spans the frame vertically at half width. Score left and right independently. A reference trajectory must have consecutive hand-labelled frames with the same annotation ID, traversing from at most 45% to at least 55% width, or the reverse. Use the first frame of its final uninterrupted move across the midpoint before reaching the far boundary. This defines a virtual crossing, regardless of actual shop entry.
- The source clock is 25 Hz. Decode every fifth frame starting at zero by index, scale to 416 × 312 and pad below to 416 square. Use the existing CPU person model and gateTracker with its existing thresholds. Compare against the same tracker with anonymous manual boxes at the same 5 Hz. No manual IDs enter either tracker. The 5343 development and 4646 evaluation frames yielded 1069 and 930 samples respectively. Each sample is reused for both directions.
- Within a clip and direction, match events one-to-one from 400 ms early to 1600 ms late. Maximize match count first, minimize total absolute timing error second. Record all misses and duplicates. The comparison stops at tracker output and cannot send alerts. There is no fixed negative trial denominator for this continuous test.

## Reproduce from the development checkout

Run from the project root with the existing Node dependencies, model, Python 3 and developer FFmpeg on PATH. The first command verifies the [source hashes](caviar-inputs.sha256) and downloads missing public files into the ignored cache. The measured FFmpeg was 9.1, with person.onnx SHA-256 c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d.

```powershell
foreach ($split in 'development','evaluation') {
  python scripts/caviar.py $split
  .\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts $split
  .\node_modules\.bin\tsx.cmd scripts/run-caviar.ts $split
}
.\node_modules\.bin\tsx.cmd scripts/caviar-inference.ts development --center
.\node_modules\.bin\tsx.cmd scripts/run-caviar.ts development --center
```

Compare .relay-cache/caviar/*-events.csv against [development](caviar-development.csv), [crop](caviar-development-center.csv) and [held-out](caviar-evaluation.csv). Times separated by vertical bars are milliseconds. Keep these results frozen. Use fresh independent footage for further tuning and evaluation.
