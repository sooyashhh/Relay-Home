# Rejected GPU endurance observations

These two tests used authorized recorded video on isolated loopback RTSP hubs. Neither run is an endurance pass. [Download the diagnostic counters](preview-interruptions.csv). No physical camera, outside service or home recording contributed.

## Before the scheduling change

Run 1798409279222 completed its controller but failed the report at 101.379 s. Five unplanned channel observations had unavailable analysis. Two other observations with positive health exceeded the later 500 ms paired-read requirement. This historical format has no separate preview serial. Blank values mean unmeasured. A positive health flag cannot prove pixel alignment in that version.

## With arrival scheduling and concurrent development checks

Run 1798524352767 monitored two channels for 1,800.030 s. The controller rejected one unplanned feed loss on the entrance channel. The dim channel also recorded a second outage after its scheduled interruption. The camera service reported both recoveries. It took 5.677 s from publisher restart to detection of recovery in the planned interruption.

Both channels stopped advancing at the 780.615 s observation. The resource sample immediately before it took 16.181 s to return. The interval between progress reports reached 16.462 s. A Windows restore point and update activity overlapped the gap. Concurrent development workloads were running. This observation cannot identify a cause. The next fresh pair appeared at 790.619 s. The scheduled ten-second reads cannot establish the precise downtime.

At 1,054.159 s one stream returned a different preview serial without analysis. The other answered healthy but measured 734 ms old at the end of both reads. At 1,418.741 s the dim stream measured 539 ms old. The application checks age when selecting a frame. The test also counts the time to collect the pair. Both conditions matter.

The entrance worker completed 10,676 checks and the dim worker 10,591. All used DirectML with directional M. Both reported a median of 50 ms and a 95th percentile of 83 ms. There were 177 progress and resource pairs. Peak sampled working set was 1,688 MiB. Those measurements describe a **failed run**. Fast inference cannot guarantee uninterrupted video. The remaining controls did not run after the assertion.

## How to read the counters

Use `python scripts/preview-diagnostics.py run-1798409279222 run-1798524352767` where the private raw reports exist. The reader accepts only finished offline reports, omits the planned dim outage and outputs numeric fields and fixed reasons. The last column is the timestamp of the next sampled good observation on that channel. An empty cell means none was observed. Run `python scripts/preview-diagnostics-test.py` for the boundary cases.

The diagnostics do not issue a pass. Run `Test-CCTV-GPU.cmd` separately and require all controller checks, the normal report and `python scripts/cctv_gpu.py run-NUMBER`. Keep the original freshness, serial, resource, recovery and incident checks. A clean isolated result cannot clear this concurrent-load limitation.
