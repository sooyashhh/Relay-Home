# Camera preview under CPU contention

Two independent Windows replay hubs ran the same night recording through local RTSP and HTTPS upload with real CPU inference. Each run required at least 20 seconds of concurrent night traffic. The phone path uses a test client. No household camera or recipient took part. See [all measured rows](preview-stress.csv), including the failed control.

## Method

Use the recordings and licence restrictions in [the tracking study](night-tracks.md). Start from the prepared development checkout with the bundled decoder, PP169, PP63, coverage fixtures, MongoDB and local Chrome. Run `node --import tsx scripts/cpu-load.ts` and then `node --import tsx scripts/cpu-load.ts --slow-worker`. The second command imposes a minimum 200 ms round trip after actual inference. It is an injected delay, not a measured native inference time. Both runs use loopback and port 18558. Do not overlap the two commands.

An aligned read has a fresh result and the same frame serial, counted once. An empty first-50 field means the test never saw 50 observations. A tentative marker is display evidence only. Peak working set combines the sampled process tree and can count shared memory twice. CPU time sums observed per-process counters, so very short processes can be missed. Wall time is the last resource sample, not the length of the night segment. The harness includes browser, test server, media and worker overhead. It excludes the separate MongoDB service.

## Results and interpretation

The native baseline yielded 187 aligned reads in 45.004 s and the revised path yielded 249 in 45.033 s. Sampled CPU time fell from 160.09 s to 117.19 s, a 26.8% reduction for this pair. Total sampled elapsed time rose from 97.742 s to 106.525 s. The intermediate arrival-only run used fewer CPU seconds than the final run. Machine load and response timing varied. Single measurements do not establish a universal speedup or capacity guarantee.

The delayed baseline timed out with nine aligned reads after 65.010 s and no visible uncertainty marker. The revised path reached 50 in 13.503 s and 200 in 45.033 s, with markers rendered and cleared. The four PP63 predictions are a repeatability check. They do not estimate household recall.

## Traceability

The baseline comes from 45be07c. The first alignment profile records the earlier implementation at a090c84. The arrival-only result was collected on the pending scheduler before the final frame-expiry fix. Revised means direct RTSP submission on decode, one worker call in flight, newest waiting frame only, and bounded waiting on a pending analysis. Every displayed overlay must match the original pixels within 500 ms. A slow worker cannot extend that lifetime. The separate GPU study measures two independent hubs.

Run `python scripts/preview-stress.py` with the seven original console logs in the ignored review directory to reproduce the CSV. A fresh clone contains the aggregate results and the test programs. It does not include the media or raw logs.
