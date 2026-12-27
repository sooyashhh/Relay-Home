# Virtual CCTV test results

Started 2026-12-27T21:15:42.225Z with two independent replay hubs. Concurrent run lasted 1800.03 s.
Each hub runs the production Windows camera pipeline and a private test database. No real camera, home LAN, recipient or emergency dispatch was involved.

## Media and processing

| Channel | Codec | Resolution | Input fps | Encoded kb/s | Worker checks | p50 / p95 ms | Multi-box checks | Max boxes |
|---|---|---|---|---|---|---|---|---|
| entrance | h264 | 640 × 480 | 15 | 970 | 10078 | 64 / 186 | 6923 | 4 |
| dim | hevc | 960 × 720 | 10 | 399 | 9736 | 64 / 187 | 7456 | 5 |
| night | h264 | 1280 × 720 | 12 | 750 | 75 | 61 / 87 | 75 | 10 |
| presence | h264 | 416 × 416 | 8 | 369 | 97 | 57 / 72 | 0 | 1 |

## Worker model use

| Channel | Nano CPU | Nano DirectML | Directional M |
|---|---|---|---|
| entrance | 0 | 10078 | 10078 |
| dim | 0 | 9736 | 9736 |
| presence | 0 | 97 | 97 |
| night | 0 | 75 | 75 |

Directional M runs in addition to Nano. Multi-box and maximum box counts above use Nano.

Bitrates are measured file averages before RTSP transport. Times include worker startup and IPC. Multi-box counts refer to detector output. No manual reference person counts were used for this loop.

## Feed failure and alerts

- entrance averaged 6.01 decoded fps across sampled intervals, with 205 replay intrusions linked to incidents and 205 local tone callbacks.
- dim averaged 5.98 decoded fps across sampled intervals, with 206 replay intrusions linked to incidents and 207 local tone callbacks.

The dim channel received a configured 450 ms one-way TCP delay, then its publisher was stopped. The harness confirmed the fault within 5.12 s of shutdown and observed automatic recovery 5.95 s after restarting the publisher. The fault check includes a five-second minimum hold.

The separate presence test observed a worker loitering signal while the directional intrusion watch correctly stayed quiet. This is expected on a directional watch. The night excerpt tested preview and inference only.

## Resource samples

Across 178 samples the combined working set ranged from 670 to 1698 MiB, starting at 1603 and ending at 752 MiB.
Median working set for the first and last 35 samples was 761 and 770 MiB respectively.
Largest interval between progress samples was 10.74 s. Both streams showed fresh analysis at every sample outside the planned interruption. Between-sample stalls may go unseen.
Average CPU consumption was 0.59 core equivalents over 175 intervals with unchanged process membership.
Samples include the local test harness, publishers, MediaMTX, workers and decoders. Excludes the system MongoDB service and other tasks on the PC. Summed working sets may count shared pages more than once.

## Boundaries

The entry clip loops and the dim feed is a darkened copy. Night video is an independent outdoor recording. Loop counts do not estimate field accuracy. This short stress check does not verify overnight stability or phone delivery. See the separate recorded crossing study for labelled metrics.

Remote developer streams were disabled during this run.
