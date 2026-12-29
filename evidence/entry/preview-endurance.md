# GPU endurance with aligned camera previews

**Passed in isolation, 29 December 2026.** Run `1798561452941` used the RTX 4050 Laptop GPU on DXGI adapter 0. Both the one-click suite and the independent validator accepted the full run. The [concurrent workload failed](preview-interruptions.md) and remains a limitation. This test assesses sampled continuity on recorded feeds. It cannot establish uninterrupted performance during system-wide stalls, household accuracy, physical phone delivery or overnight reliability.

## What changed

RTSP decode now submits the newest frame as soon as the inference worker is free. Only one request can be in flight. Readers can share a bounded wait of 180 ms when matching analysis is pending. The hub hides positions when pixels or timestamps no longer match. Neither the wait nor the new scheduling changes the alarm criteria. The report keeps the decoder counter separate from the serial attached to the displayed image.

Of 354 channel observations, one dim sample fell inside the planned interruption. All 353 remaining observations had a healthy result, advancing decoder and analysis serials, matching display and analysis serials, and a measured age no greater than 500 ms. Maximum sampled ages were 277 ms at the entrance and 275 ms on the dim feed. No sampled read needed the wait. The separate viewer unit test covers wake-up and expiry. The longest progress interval was 10.269 s against a 15 s bound.

The four channel totals add to 21,701 checks with DirectML and directional M. The concurrent portion lasted 1,800.076 s. Each channel linked 207 repeated intrusion events. The subsequent controls checked loitering without an intrusion alarm and night preview. The [CPU study](preview-stress.md) and [earlier failures](preview-interruptions.md) use separate workloads.

## Reproduction

In a prepared development checkout, confirm the adapter via `python scripts/review-adapters.py`, then run `Test-CCTV-GPU.cmd` with no concurrent builds or competing inference. Pass the exact new run folder to `python scripts/cctv_gpu.py run-NUMBER`. On this checkout the second validation was `python scripts/cctv_gpu.py run-1798561452941`. The diagnostic reader emitted zero unexpected observations. The [sanitized counters](preview-endurance.json) exclude local paths, raw frames, profiles and device identifiers. No test exemptions were added.

## Generated run summary

Started 2026-12-29T16:24:34.547Z with two independent replay hubs. Concurrent run lasted 1800.08 s.
Each hub runs the production Windows camera pipeline and a private test database. No real camera, home LAN, recipient or emergency dispatch was involved.

### Media and processing

| Channel | Codec | Resolution | Input fps | Encoded kb/s | Worker checks | p50 / p95 ms | Multi-box checks | Max boxes |
|---|---|---|---|---|---|---|---|---|
| entrance | h264 | 640 × 480 | 15 | 970 | 10797 | 46 / 76 | 7824 | 4 |
| dim | hevc | 960 × 720 | 10 | 399 | 10734 | 45 / 75 | 8325 | 5 |
| night | h264 | 1280 × 720 | 12 | 750 | 74 | 57 / 85 | 74 | 10 |
| presence | h264 | 416 × 416 | 8 | 369 | 96 | 49 / 82 | 0 | 1 |

### Worker model use

| Channel | Nano CPU | Nano DirectML | Directional M |
|---|---|---|---|
| entrance | 0 | 10797 | 10797 |
| dim | 0 | 10734 | 10734 |
| presence | 0 | 96 | 96 |
| night | 0 | 74 | 74 |

Directional M runs in addition to Nano. Multi-box and maximum box counts above use Nano.

Bitrates are measured file averages before RTSP transport. Times include worker startup and IPC. Multi-box counts refer to detector output. No manual reference person counts were used for this loop.

### Feed failure and alerts

- entrance averaged 6.01 decoded fps across sampled intervals, with 207 replay intrusions linked to incidents and 207 local tone callbacks.
- dim averaged 5.98 decoded fps across sampled intervals, with 207 replay intrusions linked to incidents and 208 local tone callbacks.

The dim channel received a configured 450 ms one-way TCP delay, then its publisher was stopped. The harness confirmed the fault within 5.13 s of shutdown and observed automatic recovery 6.69 s after restarting the publisher. The fault check includes a five-second minimum hold.

The separate presence test observed a worker loitering signal while the directional intrusion watch correctly stayed quiet. This is expected on a directional watch. The night excerpt tested preview and inference only.

### Resource samples

Across 177 samples the combined working set ranged from 634 to 1596 MiB, starting at 1524 and ending at 714 MiB.
Median working set for the first and last 35 samples was 1068 and 699 MiB respectively.
Largest interval between progress samples was 10.27 s. Both streams showed fresh analysis at every sample outside the planned interruption. Between-sample stalls may go unseen.
Average CPU consumption was 0.46 core equivalents over 174 intervals with unchanged process membership.
Samples include the local test harness, publishers, MediaMTX, workers and decoders. Excludes the system MongoDB service and other tasks on the PC. Summed working sets may count shared pages more than once.

### Boundaries

The entry clip loops and the dim feed is a darkened copy. Night video is an independent outdoor recording. Loop counts do not estimate field accuracy. This short stress check does not verify overnight stability or phone delivery. See the separate recorded crossing study for labelled metrics.

Remote developer streams were disabled during this run.
