# Development record • 27 Dec 2026 IST

Read [HANDOFF.md](HANDOFF.md) for the active checkpoint and [TEST_RESULTS.md](TEST_RESULTS.md) for proof. All work below is local on feature/relay-final. The project started this phase from public 1.14 at 8f76e06. The [historical handoff](evidence/entry/handoff-v1.14.md) preserves earlier milestones, decisions and academic work.

| Checkpoint | Completed work |
| --- | --- |
| 5a2b98e | Confirmed baseline, created missing progress record, restored strict Windows ONNX and Android type checks, checked loopback H.264 decoding. |
| ca2c08a | Normalized tracker, directional policy, versioned observations, separate Mongo incidents, explicit recovery and Android TLS event IDs. Recorded the permanent mobile-first Windows hub architecture and cross-session memory requirements. |
| cf7e5a6 | Added authenticated, headless RTSP input with backoff, ephemeral credentials, shared preview and CPU inference. Verified real static inference, one fault and reconnection. Built native Android debug APK. |
| d12d1bf | Responsive network camera setup and gate editor, keyboard and pointer manipulation, background continuity, labelled synthetic incident and PIN disarm. |
| 3472043 | Shared gate logic for webcam, selected recorder tile, dedicated viewer and background capture. Directional policy keeps presence quiet. Automated synthetic foreground and tray checks, candidate build and setup guide. |
| 4f152a9 | Corrected the timer left active by the package verification path. Rebuilt the isolated one-click candidate. Preserved the complete old handover in evidence/entry. |
| 83f1b6b | Response states, configurable visibility correlation, Mongo acknowledgement, evidence references and bounded ntfy retries. |
| 1d1d5ed | Scoped browser service, optional HTTPS, SOS control, revocation and laptop power history. |
| a267bd0 | Shared mobile-first homeowner PWA, offline shell, Activity, Hub, gate and sampled protection lab. |
| 550a47f | Native Android event receipts with Windows TLS integration and debug APK. |
| ee14fe3 | One-click candidate, separate homeowner RTSP browser, startup, rollback guide and isolated browser evidence. |

Physical pairing remains deferred. See [hardware checks](KNOWN_ISSUES.md).

## Session 3 started

Measured 120 scripted scenes across three policies, froze [raw data and results](evidence/entry/synthetic-policy.md) and added two repeatability and scoring tests. Next work is homeowner camera setup guidance, focus and responsive state checks. No hardware trials or release.

After cf8f1f7 the PWA explains camera positioning and uncertain tracks. The disarm prompt now pins the original watch. Keyboard and narrow layout checks pass. Verify the isolated preview next.
