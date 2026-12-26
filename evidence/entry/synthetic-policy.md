# Entry policy comparison • 27 December 2026

**Synthetic controller replay.** This measures decisions after a hypothetical sensor reports movement and person coordinates. It cannot establish camera accuracy, identify individuals, measure video FPS or predict how often a household will get an alert.

## Findings

The directional policy ignored all ten exits, ten parallel passes, ten approaches that turned back and ten crossings beyond the end of the line. It also missed 19 of 50 staged entries. The hardest negative case was a handoff between two people. When one disappeared outside and another appeared inside, their coordinates looked like the same person continuing across the line. All ten such scenes triggered an alarm. Review the footage before attributing an event to a person.

| Policy | TP | FP | FN | TN | Precision | Recall | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Motion flag | 50 | 60 | 0 | 10 | 45.45% | 100% | 227.5 | 295 |
| Person present | 50 | 50 | 0 | 20 | 50.00% | 100% | 0 | 1325 |
| Directional | 31 | 10 | 19 | 60 | 75.61% | 62% | 1330 | 1770 |

These results weight each scripted scene equally. There were ten variants of each of twelve scenes, with 50 positive and 70 negative labels assigned independently of the classifier. This is a stress test with correlated variants. The mix is artificial. No detector training or threshold tuning was performed on these cases. Use separate data for future tuning and a new held-out set for subsequent evaluation.

The 19 misses include ten cases with no detection until the person was inside, seven where person confidence fell below 0.5 and two fast entries without enough time to establish an outside track. The supplied observations may be ambiguous. For physical checks, include visible approach space, confirm camera placement and test simultaneous subjects. Keep camera health independent of entry decisions.

## Reproduce

Run `npm.cmd run evaluate:entry` from the project root. Compare `.relay-cache/entry-evaluation/trials.csv` with the [frozen 360-row CSV](synthetic-policy-trials.csv). The [generator](../../scripts/entry-evaluation.ts) fixes the scripted ground truth and supplies nine frames per case with 160–295 ms spacing, varied height, small positional offsets and scripted confidence. Each policy receives the same data and a new armed replay watch. The watch records decisions in memory, with no hardware, dispatch, external network or incident database. The real gateTracker runs for the directional method. No images pass through a model in this experiment.

- Motion uses a supplied movement flag after the first observation, except in the empty scene. Person presence uses any supplied detection of confidence at least 0.5. The directional policy requires an inward track in the configured gate. Each baseline uses the production watch controller to record its event.
- A positive prediction means at least one policy event in the scene. TP and FN partition the 50 entry cases. FP and TN partition the 70 other cases. Precision is TP divided by TP + FP. Recall is TP divided by TP + FN. Rates with a zero denominator are undefined.
- Timing starts at the first scripted frame and ends at the first recorded event in each true positive scene. Times use the replay clock. A person visible immediately gives 0 ms. A baseline can trigger before a crossing. Missed cases have blank times. Median averages the middle pair for even counts. The p95 uses nearest rank. These times exclude image acquisition, inference, network and phone delivery.
- A Windows Node v25.1.0 run over 3,240 frame-policy observations took 18.51 s wall time and 17.86 s process CPU time, including 360 fresh watch initializations. Peak process RSS was 125,328 KiB. Throughput was 175.03 scripted observations/s. GPU and video FPS were outside this experiment. Machine-dependent measurements are in the generated results.json.

For the separate decoder and CPU detector check, see [test results](../../TEST_RESULTS.md). Keep real footage and physical phone receipt trials separate.
