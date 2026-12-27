# Half-hour DirectML endurance on RTX 4050

Started 2026-12-27T19:15:56.976Z with two independent replay hubs. Concurrent run lasted 1800.11 s.
Each hub runs the production Windows camera pipeline and a private test database. No real camera, home LAN, recipient or emergency dispatch was involved.

## Media and processing

| Channel | Codec | Resolution | Input fps | Encoded kb/s | Worker checks | p50 / p95 ms | Multi-box checks | Max boxes |
|---|---|---|---|---|---|---|---|---|
| entrance | h264 | 640 × 480 | 15 | 970 | 10627 | 56 / 90 | 7420 | 4 |
| dim | hevc | 960 × 720 | 10 | 399 | 10148 | 57 / 92 | 7686 | 5 |
| night | h264 | 1280 × 720 | 12 | 750 | 76 | 62 / 99 | 76 | 10 |
| presence | h264 | 416 × 416 | 8 | 369 | 96 | 53 / 83 | 0 | 1 |

## Worker model use

| Channel | Nano CPU | Nano DirectML | Directional M |
|---|---|---|---|
| entrance | 0 | 10627 | 10627 |
| dim | 0 | 10148 | 10148 |
| presence | 0 | 96 | 96 |
| night | 0 | 76 | 76 |

Directional M runs in addition to Nano. Multi-box and maximum box counts above use Nano.

Bitrates are measured file averages before RTSP transport. Times include worker startup and IPC. Multi-box counts refer to detector output. No manual reference person counts were used for this loop.

## Feed failure and alerts

- entrance averaged 6.01 decoded fps across sampled intervals, with 207 replay intrusions linked to incidents and 207 local tone callbacks.
- dim averaged 5.98 decoded fps across sampled intervals, with 206 replay intrusions linked to incidents and 207 local tone callbacks.

The dim channel received a configured 450 ms one-way TCP delay, then its publisher was stopped. The harness confirmed the fault within 5.13 s of shutdown and observed automatic recovery 6.75 s after restarting the publisher. The fault check includes a five-second minimum hold.

The separate presence test observed a worker loitering signal while the directional intrusion watch correctly stayed quiet. This is expected on a directional watch. The night excerpt tested preview and inference only.

## Resource samples

Across 178 samples the combined working set ranged from 664 to 1642 MiB, starting at 1550 and ending at 771 MiB.
Median working set for the first and last 35 samples was 1094 and 763 MiB respectively.
Largest interval between progress samples was 10.35 s. Both streams showed fresh analysis at every sample outside the planned interruption. Between-sample stalls may go unseen.
Average CPU consumption was 0.54 core equivalents over 175 intervals with unchanged process membership.
Samples include the local test harness, publishers, MediaMTX, workers and decoders. Excludes the system MongoDB service and other tasks on the PC. Summed working sets may count shared pages more than once.

## Boundaries

The entry clip loops and the dim feed is a darkened copy. Night video is an independent outdoor recording. Loop counts do not estimate field accuracy. This half-hour check does not verify overnight stability or phone delivery. See the separate recorded crossing study for labelled metrics.

Remote developer streams were disabled during this run.


## Reproduction and limitations

The original run on 97f9344 used the explicit offline environment in [the detector study](review-study.md) with RELAY_CCTV_SECONDS=1800. DXGI listed the RTX 4050 at index 0. During simultaneous replay both matching worker processes appeared in the NVIDIA compute process list. This was a spot check of device attribution. Each completed worker reply carried backend evidence. All 20,947 replies used both DirectML Nano and directional M, including drain. The only calls over 1,200 ms were the four first previews, at 5,136 / 5,552 / 1,772 / 1,953 ms for dim / entrance / presence / night. Long previews are startup delays, not current frames for arming.

Run Test-CCTV-GPU.cmd after restoring the offline fixtures and pinned M. Use -Adapter N for a different DXGI index. The strict verifier requires the matching local run directory, raw report and sanitized metrics. For the archived [measurements](gpu-soak.json) the local directory field is deliberately absent. No private incident IDs or paths are published. Automatic recovery took 6,747 ms after restart. The 413 linked entries are repeated loop events. CPU fallback after hard exits and the HTTPS recovery work landed after this run and have separate checks.
