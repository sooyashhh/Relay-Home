# Relay Home verification record

13 December 2026 · Simulation · Windows laptop, Chrome 158.0.8127.108 and Android 15 AOSP

The web client uses Three.js. The React Native app uses two local images from the same overhead camera with native room targets, positions and effects. Android checks use the x86_64 emulator. The APK also contains arm64 libraries. A physical phone, audible sound, physical internet outage and a separate presentation machine remain untested.

## Acceptance checks

| Question | Result and evidence |
| --- | --- |
| Can a viewer start a drill or obtain the answer key? | The server denied HTTP and socket commands and protected the reveal. See [service tests](../../tests/service.test.ts) and [HTTPS and WSS checks](../../tests/transport.test.ts). |
| Does repeating a seed reproduce the drill? | The service test compares observations, decision evidence, fictional contacts and detection sequences. Each run receives a fresh identity. Delivery latency varies independently. |
| Can a hidden label change a decision? | Changing private labels and future data left the observation prefix unchanged. The [model tests](../../tests/entry-model.test.ts) also check both exported models against Python at a tolerance of 1e-10. [Familiar](../../evidence/web-familiar-entry.png) and [unusual](../../evidence/web-unusual-entry.png) returns produced quiet decisions. |
| Are the emergency comparisons reproducible? | Unit checks cover smoke, fire, LPG, item loss, voltage variation, sustained load, fault indication, distress and posture with benign controls. The [browser drill script](../../scripts/hazard-check.ts) exercises 16 choices at accelerated speed. The [paired browser check](../../scripts/browser-check.ts) covers both entry trials and smoke at normal speed. |
| What happens when internet access is lost? | [The recorded rehearsal](../../evidence/offline/reconnect.json) blocked guest off-subnet routes, retained the laptop route and restricted Chrome to loopback. Both clients acknowledged one incident. [The second local service](../../evidence/offline/sync.json) received the queued run once across repeated restarts. |
| What if the phone loses the laptop too? | [Android showed stale data](../../evidence/offline/android-disconnected.png) and retained history. After reconnection its snapshot matched the server. The same incident had two fictional contacts and one local sound record. No real calls or messages occurred. |
| Can the system distinguish unavailable inputs? | [Rules-only mode](../../evidence/web-fallback-unusual-entry.png) removes the model score. [Electrical tests](../../tests/electrical.test.ts) distinguish missing voltage from actual zero supply. [Activity tests](../../tests/activity.test.ts) reject missing movement as proof of inactivity. |
| Can a saved observation be retrieved after restart? | The MongoDB restart test retrieved the run. Chrome reloaded cached data after the service stopped. [Android replay](../../evidence/offline/replay.json) crossed the detection point without adding sounds or changing saved readings. |
| Do the reported numbers agree? | All three confusion matrices and derived metrics were recomputed from [held-out predictions](../../ml/artifacts/predictions.csv). The browser test checked all counts, percentages and example counts. The [frozen measurements](results-v1.json) passed two successive validations. Each academic document must be checked against this version. |
| Does the app launch on a fresh device? | On a new AVD, the package was absent before install. The [installed APK digest](../../evidence/fresh/install.json) matched the signed build. The [first screen](../../evidence/fresh/android-first-launch.png) showed pairing with the demo backend and Metro stopped. |

## Frame measurements

The revised and previous builds replayed the same smoke incident during one emulator boot. The [revised build](../../evidence/profile-idle16-candidate/build.json) missed 14 of 257 cursor frames. The [previous build](../../evidence/profile-idle16-reference/build.json) missed 15 of 258. The revised build missed more deadlines during startup and while opening history. Available host memory varied by about 493 MiB. A single comparison cannot establish a general speed improvement. The [phase tables](preliminary-results.md#android-replay-rendering) also retain earlier measurements under different load.

## Evidence boundaries

The 28 original automated checks passed. See [desktop evidence](../../evidence/desktop) for light and dark normal, alert, disconnected and replay states at 1366×768 and 1920×1080. The [Android evidence](../../evidence/offline) uses 360×800 and 412×915 density-independent pixels. On smaller screens scroll down past the disconnected pairing form to reach the replay controls.

All 11 [paired foreground trials](../../evidence/delivery.csv) used the packaged APK, Chrome and the local server on a single laptop. Both screens acknowledged all 11 incidents. The 1,297.4 ms browser round trip during kitchen fire is included. With 11 trials, nearest-rank p95 equals the maximum. This is a small emulation study. Acknowledgement measures a software callback, so no physical display or audio delay is inferred.

The [verification guide](../../README.md#verification) lists reproduction commands. Run tests on a disposable demonstration database and keep the presentation service stopped during automated device checks.

## Release rehearsal on 15 December 2026

The first extraction exposed a startup defect. The examiner route returned HTTP 404 inside a folder beginning with a dot. The server now resolves its page relative to the web build. The [new regression check](../../tests/web-root.test.ts) reproduced the failure and then passed. All 29 tests, type checking and lint passed. The launch check loaded the production client and authenticated both roles using the actual terminal interface.

The [timed walkthrough](../../evidence/rehearsal20/timed.txt) used a 1366 × 768 dashboard and a separate 360 × 800 touch viewport in Chrome. With seed 24 the familiar return completed at 21.2 seconds. The examiner revealed the trial, the resident inspected a false alert and the smoke drill paused with evidence at 105.1 seconds. The power calculation, silent replay and reset finished by 146.2 seconds. The test waited through the three-minute mark. A presenter still needs to check the spoken script, projection and audible tone.

A [clean Android install](../../evidence/rehearsal20/install.json) shared the [same incident](../../evidence/rehearsal20/reconnect.json) with the dashboard during a virtual WAN outage. Android caught up from observation 9 to 12 after its laptop route returned. The [local history service](../../evidence/rehearsal20/sync.json) retained one record after two restarts. [Cold replay](../../evidence/rehearsal20/verified.json) preserved the cache and sound records. This follow-up is separate from the original 11 paired measurements.
