# Relay Home virtual CCTV checks

## Extended virtual test

The [30-minute run](cctv-endurance.md) completed 20,152 simultaneous-channel worker checks with 344 replay intrusions linked to stored incidents. The dim channel recovered automatically 6.98 seconds after restarting its publisher. The [sanitized measurements](cctv-endurance.json) cover 178 process samples. The harness shared the laptop with offline detector research during part of the run. The original attempt ended early because a WMI resource query timed out. This fresh full run used direct Windows process counters. No overnight or physical device result is implied.

## Run from the development checkout

Double-click **Test-CCTV.cmd** in the repository root on the project Windows x64 laptop. The console shows progress, then prints the path to a timestamped summary. The first run downloads public test files. Use only a development machine with the existing Node 22 project dependencies, Python 3, a local MongoDB service, FFmpeg and FFprobe with libx264 and libx265. No production camera login or phone pairing is involved.

- The default command includes two short, video-only developer checks and a 180-second concurrent local test. If a public stream is unavailable the report labels it separately. A zero exit indicates successful local checks. Check public rows independently.
- For cached loopback only, run **.\Test-CCTV.cmd -Offline** in PowerShell. A missing fixture fails the offline preflight. Run one suite at a time. Reserve loopback TCP ports 18568 and 18569. Stop if they are in use.
- To vary duration, set $env:RELAY_CCTV_SECONDS in the launching shell from 60 through 86400. Keep the laptop awake on safe power. The long setting is for supervised trials. Set $env:RELAY_CCTV_UNATTENDED='1' for a noninteractive console.
- See .relay-cache/crowd/run-*/summary.md, metrics.json, report.md and report.json. The raw report can include an absolute development path. Publish only reviewed, scrubbed measurements. If interrupted, inspect the last progress row. A report without a final pass is incomplete.

The controls above run a development harness. The packaged homeowner EXE does not include MediaMTX, encoders, recordings, test roles or public RTSP addresses.

## What is actually connected

Two FFmpeg publishers stream a permitted 26-second excerpt from OneShopOneWait1front into a loopback-only [MediaMTX 1.23.0](https://github.com/bluenviron/mediamtx/releases/tag/v1.23.0) instance over RTSP/TCP. One is 640 × 480 H.264 at 15 fps. The second is dimmed, resized and re-encoded at 960 × 720 HEVC at 10 fps. These share a recording and are not independent accuracy trials. A TCP relay delays server traffic on the second channel by 450 ms, then the harness terminates and restarts its publisher. It checks continuing frames on the first channel, exactly one fault and recovery on the second, and healthy video at the end.

Each channel owns an isolated test service and database. Both run the existing camera controller, the pinned Windows FFmpeg decoder, ONNX CPU worker and tracker. The watch controller records replay incidents in MongoDB. The harness checks links from crossing IDs to incidents and counts local tone callbacks. The production app still has **one active watch per hub**. Replay never tests real phone delivery. The two-channel test measures concurrent pipeline operation without enabling two homeowner watches.

One separate RTSP loop repeats a public still to exercise the real loitering timer. A directional gate must stay quiet for presence alone. A separate accelerated controller test verifies that a presence-enabled watch can report loitering. Another RTSP loop tests a 1280 × 720, 12 fps real outdoor night excerpt through preview and inference. No night labels or physical infrared camera are available. The daytime source is an indoor recorded scene. Dimmed footage is a controlled brightness change.

The accelerated 24-hour check uses one virtual tick per second and an in-memory replay sink. It is separate from elapsed camera runtime. It injects duplicate crossing commands, 12 seven-second outages and fresh pulses. It verifies 48 unique intrusions, 12 faults, 12 recoveries and the 30-record UI history bound. The live integration harness collects incident links during the test to avoid losing older evidence when that display window rolls.

## Sampling sensitivity

After the virtual test, run .\node_modules\.bin\tsx.cmd scripts/cctv-codec-study.ts from the repository root for a separate labelled comparison. It reads the two encoded files with the same bundled decoder and 6 Hz image size as the hub. The detector, tracking and gate logic are the release code. This is a separate source-time calculation. It excludes RTSP transport, database and mobile delivery. The live pipeline above verifies those local event links but lacks frame timestamps aligned with the annotations.

The 26 s excerpt has three labelled rightward crossings at 6.96, 7.84 and 17.68 seconds. Two occur 880 ms apart. Start decoding at each whole input-frame offset shorter than one 6 Hz sample period. Compare at the preset −400 to +1600 ms source-time tolerance.

| Encoded feed | Start frame | Matches | False positives | Misses | Close matches |
|---|---:|---:|---:|---:|---:|
| H.264 | 0 | 2 | 0 | 1 | 1/2 |
| H.264 | 1 | 3 | 0 | 0 | 2/2 |
| H.264 | 2 | 3 | 0 | 0 | 2/2 |
| Dimmed HEVC | 0 | 3 | 0 | 0 | 2/2 |
| Dimmed HEVC | 1 | 2 | 0 | 1 | 1/2 |

The [five runs](cctv-codec.csv) reuse the same people. Two runs missed one of the close pair. Three detected both. No unmatched reports occurred in these five short replays. That corresponds to 100% precision in each replay and 66.7% or 100% recall depending on the start frame. These observations are correlated. Codec, brightness, sampling and resolution vary together, so the results cannot isolate a codec effect or estimate field accuracy.

## Remote developer checks and provenance

Only the [Wowza official RTSP test](https://www.wowza.com/developer/rtsp-stream-test) and [Leone25 developer pattern](https://github.com/Leone25/rtsp-test-stream) are referenced, with no generic source option. A fixed video-only client republishes a successful source to the test loopback relay. It opens the actual production preview without arming. No public credentials, downloaded recordings or external alert data are sent. The production camera address check still requires local addresses. No private or randomly discovered streams are contacted.

In the first connected smoke run, Wowza returned **403 Forbidden** on SETUP. No Wowza video was verified. The Enrico test pattern reached the decoder and CPU worker in 5932 ms after the hub connection request. It was unarmed. See [public outcome log](cctv-public.json) for the separate results.

[EC funded CAVIAR project, IST 2001 37540](https://homepages.inf.ed.ac.uk/rbf/CAVIAR/) supplies [recordings and annotations](https://homepages.inf.ed.ac.uk/rbf/CAVIARDATA1/) under CC BY-SA. [Venice at night by Amada44](https://commons.wikimedia.org/wiki/File:Venice_at_night.webm) is [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The suite takes a silent video excerpt from the beginning, trims and resizes it and changes its frame rate. Keep attribution and share alike for adaptations. The test-only NASA image, binary and release notices are in THIRD_PARTY_NOTICES.md. No raw video is bundled.

[Labelled crossing study](crowd-study.md) · [Recorded performance](cctv-performance.md) · [Detailed samples](cctv-metrics.json)
