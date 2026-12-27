# Virtual CCTV test results

Started 2026-12-27T10:12:59.439Z with two independent replay hubs. Concurrent run lasted 300.17 s.
Each hub runs the production Windows camera pipeline and a private test database. No real camera, home LAN, recipient or emergency dispatch was involved.

## Media and processing

| Channel | Codec | Resolution | Input fps | Encoded kb/s | Worker checks | p50 / p95 ms | Multi-box checks | Max boxes |
|---|---|---|---|---|---|---|---|---|
| entrance | h264 | 640 × 480 | 15 | 970 | 1400 | 95 / 345 | 962 | 4 |
| dim | hevc | 960 × 720 | 10 | 399 | 1297 | 99 / 361 | 1028 | 5 |
| night | h264 | 1280 × 720 | 12 | 750 | 74 | 38 / 59 | 74 | 9 |
| presence | h264 | 416 × 416 | 8 | 369 | 91 | 59 / 222 | 0 | 1 |

Bitrates are measured file averages before RTSP transport. Times include worker startup and IPC. Multi-box counts refer to detector output. No manual reference person counts were used for this loop.

## Feed failure and alerts

- entrance averaged 6.00 decoded fps across sampled intervals, with 25 replay intrusions linked to incidents and 25 local tone callbacks.
- dim averaged 5.82 decoded fps across sampled intervals, with 31 replay intrusions linked to incidents and 32 local tone callbacks.

The dim channel received a configured 450 ms one-way TCP delay, then its publisher was stopped. The harness confirmed the fault within 5.58 s of shutdown and observed automatic recovery 6.48 s after restarting the publisher. The fault check includes a five-second minimum hold.

The separate presence test observed a worker loitering signal while the directional intrusion watch correctly stayed quiet. This is expected on a directional watch. The night excerpt tested preview and inference only.

## Resource samples

Across 30 samples the combined working set ranged from 538 to 777 MiB, starting at 689 and ending at 556 MiB.
Average CPU consumption was 1.39 core equivalents over 27 intervals with unchanged process membership.
Samples include the local test harness, publishers, MediaMTX, workers and decoders. Excludes the system MongoDB service and other tasks on the PC. Summed working sets may count shared pages more than once.

## Boundaries

The entry clip loops and the dim feed is a darkened copy. Night video is an independent outdoor recording. Loop counts do not estimate field accuracy. This short stress check does not verify overnight stability or phone delivery. See the separate recorded crossing study for labelled metrics.

Remote developer streams were disabled during this run.
