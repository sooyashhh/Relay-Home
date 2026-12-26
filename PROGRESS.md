# Development record • 27 Dec 2026 IST

Read [HANDOFF.md](HANDOFF.md) for the active checkpoint and [TEST_RESULTS.md](TEST_RESULTS.md) for proof. All work below is local on feature/relay-final. The project started this phase from public 1.14 at 8f76e06. The [historical handoff](evidence/entry/handoff-v1.14.md) preserves earlier milestones, decisions and academic work.

| Checkpoint | Completed work |
| --- | --- |
| 5a2b98e | Confirmed baseline, created missing progress record, restored strict Windows ONNX and Android type checks, checked loopback H.264 decoding. |
| ca2c08a | Normalized tracker, directional policy, versioned observations, separate Mongo incidents, explicit recovery and Android TLS event IDs. Recorded the permanent mobile-first Windows hub architecture and cross-session memory requirements. |
| cf7e5a6 | Added authenticated, headless RTSP input with backoff, ephemeral credentials, shared preview and CPU inference. Verified real static inference, one fault and reconnection. Built native Android debug APK. |
| d12d1bf | Responsive network camera setup and gate editor, keyboard and pointer manipulation, background continuity, labelled synthetic incident and PIN disarm. |
| 3472043 | Shared gate logic for webcam, selected recorder tile, dedicated viewer and background capture. Directional policy keeps presence quiet. Automated synthetic foreground and tray checks, candidate build and setup guide. |
| Close camera resources on every Windows runtime exit | Corrected the timer left active by the package verification path. Rebuilt the isolated one-click candidate. Preserved the complete old handover in evidence/entry. |

## Homeowner priorities

The primary product is a single mobile-first responsive web application for Android, iPhone and desktop with PWA support planned. Keep local AI, background processing, automatic startup and simple installation on Windows. Native Android features remain supported. Keep physical phone pairing for later. See [decisions](DECISIONS.md) for evidence, privacy and SOS preferences.

## Next

Package verification passed in both browsers and automatic startup mode. Begin the Session 2 decision table in tests/watch.test.ts and the shared controller, then build secure paired web access and the PWA. See [MASTER_PLAN.md](MASTER_PLAN.md). Physical tests remain separately tracked in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

27 Dec Session 2 • Session 2 started at 4f152a9. Implemented independent controller states, configurable visibility correlation, durable acknowledgement, evidence references and bounded ntfy retries. Next • Build apps/server/src/homeowner.ts and apps/web/home for scoped HTTPS, a single-use code, revocation, preview, action controls, stale handling and shell-only offline support. Verify two isolated browser profiles.

27 Dec Session 2 • 83f1b6b followed by scoped homeowner service, per-origin browser grants, optional HTTPS listener, SOS control and Windows power monitoring. Next • Implement the shared PWA under apps/web/home. Homeowners need a calm, clear, immediate view of the real hub with charcoal surfaces and lavender controls, following the approved Phantom reference. Verify launch, phone and desktop sizes, offline, stale commands and receipt handling.

27 Dec Session 2 • Home PWA and simulated protection lab built on the HTTPS hub at 1d1d5ed. The original electrical circuit and tests are unchanged. Next • Add event-specific Android device receipts to AlertLink.kt and wireless.ts. Rebuild native debug APK, test TLS receipts, run full tests, package and recheck candidate.

27 Dec Session 2 • a267bd0 followed by Android foreground receiver delivery receipts. Paired TLS status supports idempotent event receipt updates while keeping human acknowledgement explicit. Next • Review running Session 2 Windows candidate and PWA RTSP browser tests in .relay-cache/s2pack-*.log and s2reg-*.log. Check both launch paths and document the setup.
