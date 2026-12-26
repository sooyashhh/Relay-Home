# Session 1 checks

27 Dec 2026, root PowerShell, main baseline 8f76e06. Existing lockfile and installed modules. npm.cmd run build passed with a chunk warning. npm.cmd test passed 45 of 45 with MongoDB. npm.cmd run lint passed. npm.cmd run typecheck failed TS7016 on onnxruntime-node, TS18046 on its output and TS2353 on fork options. Logs .relay-cache/base27-*.log.
After fixing types in Windows and Android, npm.cmd run typecheck and npm.cmd run lint both passed. Local H.264 MediaMTX/FFmpeg smoke probe decoded 692224 RGBA bytes and YOLOX CPU returned one person (0.92588). Full fixture script follows.

npm.cmd test passed 48/48 including TLS loopback and synthetic crossing tests. npm.cmd run typecheck and npm.cmd run lint passed. See .relay-cache/gate27-*.log. No physical phone or camera tested.

Root .\scripts\build-android.ps1 passed (153063792 byte debug APK). .\scripts\rtsp-fixture.ps1 and npm.cmd run test:rtsp passed after correcting a false visionLost on the first reconnected frame. 13 s still H.264, CPU score 0.92588, one fault and local tone callback, Mongo linkage, fresh recovery, PIN stop. Logs .relay-cache/rtsp2.log, android27.log. npm.cmd run typecheck and lint passed. No real camera, recipients or physical pairing.

npm.cmd run build and npm.cmd run test:rtsp -- --browser passed. Checked 390×844 and 1366×768 screenshots, keyboard and pointer changes, armed without tabs for 7.2 s, reopen, one explained synthetic entry persisted despite duplicate pulse and PIN disarm. See .relay-cache/rtsp-ui2.log. Corrected inline channel help and redundant header controls. Recheck final mobile header selector.

npm.cmd run build, typecheck, lint, test:gate, test:watch, test:tray and test:rtsp -- --browser passed. npm.cmd test passed 49/49. Inspected command layout and corrected stale Away guidance and overlapping controls on 390 px. Logs .relay-cache/verify27-*, candidate27-*, integrate-*. No real devices tested.
