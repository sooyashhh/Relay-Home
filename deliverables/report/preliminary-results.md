# Relay Home | Preliminary results

## Unusual entry classification

The held-out split comprised 576 trials from 12 synthetic households. 539 trials met the shared evidence requirement. Of these, 167 were unusual (31.0%). Missing data excluded 37 trials, including 9 unusual examples.

| Detector | TP | TN | FP | FN | Accuracy | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Fixed clock | 52 | 262 | 110 | 115 | 58.3% | 32.1% | 31.1% | 31.6% |
| Household model | 148 | 349 | 23 | 19 | 92.2% | 86.5% | 88.6% | 87.6% |
| Without routine features | 167 | 0 | 372 | 0 | 31.0% | 31.0% | 100.0% | 47.3% |

The model without routine features flagged every eligible trial. Its high recall came with 372 false alerts.

These figures measure synthetic entry timing. Emergency rules are evaluated separately. See [raw predictions](../../ml/artifacts/predictions.csv) and [experiment design](../../ml/README.md).

## Foreground delivery

ADB reverse · Android 15 emulator and Chrome. Server monotonic dispatch to returned foreground render acknowledgement. Nearest-rank quantiles. Simulation delays use the observation clock. The same laptop hosted the server, browser and Android emulator. A render acknowledgement is a software signal. It does not establish physical display timing, sound audibility or emergency response.

| Client | Trials | Attempts | Acknowledged | Missing | Median (ms) | p95 (ms) |
|---|---|---:|---:|---:|---:|---:|
| Web dashboard | All drills | 11 | 11 | 0 | 19.0 | 1297.4 |
| Web dashboard | Smoke repeats | 3 | 3 | 0 | 19.0 | 42.4 |
| Android app | All drills | 11 | 11 | 0 | 82.7 | 278.5 |
| Android app | Smoke repeats | 3 | 3 | 0 | 113.7 | 175.3 |

The smoke repeats are included in all drills. At these sample sizes the nearest-rank p95 is the largest observed value. The samples are too few for a stable estimate of tail latency.

- Web dashboard took 1297.4 ms on its slowest acknowledged drill, kitchen-fire (run `eca42eca-e1e0-452c-b2d8-5e1711efa403`).
- Android app took 278.5 ms on its slowest acknowledged drill, voltage-swing (run `150ac75e-60af-4629-95e8-821494dc0d1a`).

All measured responses are included. The timestamps alone cannot isolate the cause of a slow acknowledgement.

## Simulation clock

| Trial | First observed change | Rule decision | Delay (s) | Repeats |
|---|---:|---:|---:|---:|
| kitchen-fire | 6 | 9 | 3 | 1 |
| lpg-rise | 6 | 10 | 4 | 1 |
| entry-item-loss | 6 | 12 | 6 | 1 |
| voltage-swing | 6 | 8 | 2 | 1 |
| sustained-load | 6 | 9 | 3 | 1 |
| short-circuit | 6 | 6 | 0 | 1 |
| distress-signal | 8 | 8 | 0 | 1 |
| fall-motion | 6 | 9 | 3 | 1 |
| kitchen-smoke | 6 | 9 | 3 | 3 |

Observation 1 corresponds to zero simulation seconds. Delay is the difference between the first relevant observed change and rule detection. It excludes client delivery. [Raw delivery records](../../evidence/delivery.csv) contain the matching run and incident IDs.

## Offline rehearsal

The Android emulator and Chrome acknowledged smoke incident `d4079cd4-7cb3-437d-b099-1cdcaf5d5fc2` while the emulator could reach the laptop on its virtual subnet and the history service was stopped. After a separate loss of the laptop connection, Android caught up from observation 9 to 11. Its cache held one incident, two fictional contact records and one sound record.

One completed run waited in the outbox. The queue emptied after the local history process returned. The run appeared once after 2 additional restarts. This test used a virtual LAN and a second local process. Physical Wi-Fi and a hosted service remain untested.

[Reconnection evidence](../../evidence/offline/reconnect.json) · [History records](../../evidence/offline/sync.json) · [Recorded replay](../../evidence/offline/replay.json)

## Android replay rendering

The same cached smoke recording was replayed on Android 15 at 360×800 dp. Each link opens an Android graphics summary for one phase. The app process restarted each time. The first test of the revised app followed an emulator reboot. Host load and available memory varied. These observations do not establish a rendering speedup.

| Build and run | Phase | Frames | Missed deadlines | Frame time p95 (ms) |
|---|---|---:|---:|---:|
| Previous build | [Cold start](../../evidence/profile-before/cold-start.txt) | 28 | 6 | 121 |
| Previous build | [Open history](../../evidence/profile-before/open-history.txt) | 221 | 22 | 36 |
| Previous build | [Move replay cursor](../../evidence/profile-before/replay-cursor.txt) | 262 | 17 | 21 |
| Revised build after boot | [Cold start](../../evidence/profile-after-boot/cold-start.txt) | 22 | 6 | 450 |
| Revised build after boot | [Open history](../../evidence/profile-after-boot/open-history.txt) | 176 | 47 | 85 |
| Revised build after boot | [Move replay cursor](../../evidence/profile-after-boot/replay-cursor.txt) | 244 | 34 | 57 |
| Revised build repeat | [Cold start](../../evidence/profile/cold-start.txt) | 24 | 10 | 250 |
| Revised build repeat | [Open history](../../evidence/profile/open-history.txt) | 209 | 43 | 69 |
| Revised build repeat | [Move replay cursor](../../evidence/profile/replay-cursor.txt) | 249 | 36 | 53 |
| [matched16 · 80877DF5 · 728 MiB free](../../evidence/profile-matched16-candidate/build.json) | [Cold start](../../evidence/profile-matched16-candidate/cold-start.txt) | 16 | 11 | 300 |
| [matched16 · 80877DF5 · 728 MiB free](../../evidence/profile-matched16-candidate/build.json) | [Open history](../../evidence/profile-matched16-candidate/open-history.txt) | 123 | 76 | 150 |
| [matched16 · 80877DF5 · 728 MiB free](../../evidence/profile-matched16-candidate/build.json) | [Move replay cursor](../../evidence/profile-matched16-candidate/replay-cursor.txt) | 237 | 42 | 48 |
| [matched16 · 9F645D6B · 1771 MiB free](../../evidence/profile-matched16-reference/build.json) | [Cold start](../../evidence/profile-matched16-reference/cold-start.txt) | 27 | 5 | 150 |
| [matched16 · 9F645D6B · 1771 MiB free](../../evidence/profile-matched16-reference/build.json) | [Open history](../../evidence/profile-matched16-reference/open-history.txt) | 226 | 24 | 48 |
| [matched16 · 9F645D6B · 1771 MiB free](../../evidence/profile-matched16-reference/build.json) | [Move replay cursor](../../evidence/profile-matched16-reference/replay-cursor.txt) | 240 | 35 | 57 |
| [idle16 · 00C23815 · 1110 MiB free](../../evidence/profile-idle16-candidate/build.json) | [Cold start](../../evidence/profile-idle16-candidate/cold-start.txt) | 22 | 8 | 250 |
| [idle16 · 00C23815 · 1110 MiB free](../../evidence/profile-idle16-candidate/build.json) | [Open history](../../evidence/profile-idle16-candidate/open-history.txt) | 233 | 19 | 40 |
| [idle16 · 00C23815 · 1110 MiB free](../../evidence/profile-idle16-candidate/build.json) | [Move replay cursor](../../evidence/profile-idle16-candidate/replay-cursor.txt) | 257 | 14 | 18 |
| [idle16 · 80877DF5 · 1603 MiB free](../../evidence/profile-idle16-reference/build.json) | [Cold start](../../evidence/profile-idle16-reference/cold-start.txt) | 27 | 6 | 350 |
| [idle16 · 80877DF5 · 1603 MiB free](../../evidence/profile-idle16-reference/build.json) | [Open history](../../evidence/profile-idle16-reference/open-history.txt) | 235 | 18 | 42 |
| [idle16 · 80877DF5 · 1603 MiB free](../../evidence/profile-idle16-reference/build.json) | [Move replay cursor](../../evidence/profile-idle16-reference/replay-cursor.txt) | 258 | 15 | 27 |

Each named pair used one boot and the same saved run for both APKs. The first eight digits identify the APK hash. Available host memory was sampled before each test. Differences in host load and execution order limit these comparisons.

The two seated trials produced 54 rendered frames with movement enabled and 7 with reduced motion. These counts include UI updates during the approach to the seat. Fewer frames are expected when interpolation is suppressed. See the [pose checks](../../evidence/poses/motion.json).

Frame times describe local drawing. The earlier delivery measurements cover a separate run from server dispatch to client acknowledgement. They should be reported separately.
