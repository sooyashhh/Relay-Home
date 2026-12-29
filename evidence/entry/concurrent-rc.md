# Two virtual cameras with a competing video encoder

**Passed on 29 December 2026.** Test run 1798564383900 processed two local RTSP streams for 1,800.248 seconds while an independent four-thread x264 job continuously transcoded the pinned night clip to a null sink. The RTX 4050 Laptop GPU ran DirectML Nano and directional M. This result describes the tested laptop and workload. It does not supersede the [failed concurrent runs](preview-interruptions.md) or establish unattended protection through Windows maintenance, suspend or arbitrary host stalls.

## What changed

A completed frame can be fresh at selection and expire before a viewer sees it. For example, a 440 ms result delayed by another 80 ms is 520 ms old. When a newer result is already in flight and the old result is over 320 ms, the viewer can join the existing shared wait of up to 180 ms. The hub checks age again after bitmap encoding. A frozen source cannot justify drawing an expired overlay. The detector, incident rules, exact frame match and 500 ms acceptance limit are unchanged.

A 90-second control before this change passed with a competing encoder, including 1,217 worker checks across the suite. Neither the short control nor the 30-minute run reproduced the earlier host-wide pause. The timing boundary has deterministic regression tests. No sampled read in this endurance run recorded a positive wait, so the pass cannot be attributed to waiting.

## Measurements

| Measure | Entrance | Dim |
|---|---:|---:|
| Stream | H.264, 640 × 480, 15 fps | H.265, 960 × 720, 10 fps |
| Worker checks | 10,799 | 10,758 |
| Worker median / 95th percentile | 52 / 80 ms | 52 / 79 ms |
| Eligible aligned samples | 178 / 178 | 177 / 177 |
| Maximum eligible age | 303 ms | 285 ms |
| Linked local intrusion incidents | 206 | 209 |

One of 356 channel observations fell within the deliberate dim interruption. The harness applied 450 ms one-way delay, stopped that publisher and confirmed loss. Recovery was observed 5.714 seconds after publisher restart. There was no additional outage in the recorded event history. All 355 other samples had advancing analysis, exact serial alignment and age at most 500 ms. The largest interval between polls was 10.261 seconds. Short stalls between polls could be missed.

The separate night and presence controls added 75 and 96 worker checks. The total was 21,728 DirectML Nano and matching directional M checks with zero CPU fallback. The presence control registered loitering without a directional alarm. Intrusions are repeated replay events linked to isolated test incidents. They are neither unique people nor evidence of phone delivery.

The encoder progressed from 94 to 292,475 frames between the first and last resource samples and averaged 3.38 CPU core equivalents, calculated from CPU milliseconds divided by elapsed milliseconds. Process-tree working set peaked at 1,818 MiB and may double-count shared memory. The test excludes the separate database service from that measurement.

## Reproduction

Use the prepared development checkout on the verified adapter with cached licensed inputs, no other replay and loopback port 18558 available. Run Test-CCTV-GPU.cmd -Concurrent once. Check the new run with python scripts/cctv_gpu.py run-NUMBER --concurrent and python scripts/preview-diagnostics.py run-NUMBER. Run python scripts/cctv-report-test.py to verify the [sanitized measurements](concurrent-rc.json) from a fresh checkout. The test reinstates only a temporary directory field. Raw media and local profiles stay private.

See the [isolated GPU study](preview-endurance.md) and [CPU experiments](preview-stress.md). This test used local recorded video, no physical cameras or remote recipients. Avoid parallel builds and OS maintenance during the examination. Check coverage after any interruption.
