# Relay Home architecture

## Product boundary

The Windows laptop owns long-lived processing. A homeowner can leave the web app without turning off a hub-owned sensor. The shared React app in apps/web is the primary interface on small screens and desktop. The Windows launcher installs and starts services, handles tray status and local setup. Do not build a parallel desktop dashboard. Retain the native Android camera, secure link, SOS and alert receiver. Reuse packages/core contracts for native functions.

## Session 1 integration

The existing Express watch service serializes commands, validates the owning sensor and PIN, and publishes WatchState to authenticated subscribers. Existing browser webcam and viewer watches require a foreground tab unless handed to the Windows capture worker. Android can own the single watch. Windows owns RTSP directly, with one decoder supplying both the preview and inference. Pass only normalized gate geometry and watch actions to the hub after connection. Treat lost frames, stationary frames and unavailable inference separately.

WatchEvent.id remains the watch ID for compatibility. Its optional observation carries version 1, unique eventId, sourceId, watchId, ISO timestamp, sourceKind, type, health, reasonCodes and applicable trackId, zoneId, direction and confidence. Confidence is detector confidence. Unknown values are omitted. MongoDB watch_events retains observations and watch_incidents stores linked severity, evidence references, delivery attempts and acknowledgement. Empty lists or null mean there is no recorded proof. No external dispatch for replay or simulation.

## Mobile access boundary

Keep current loopback administration and native paired TLS separate. The optional private HTTPS origin on port 4319 uses revocable 30-day grants. The home Wi-Fi listener requires QR approval. The local laptop and legacy managed routes retain five-minute codes with five attempts. Native receiver pairing is separate. Share the same responsive routes across browsers. Cache only versioned public shell assets in the PWA. Reconnect to the authoritative hub state before enabling controls. Show the last observation time and stale status while disconnected. Never queue arm, disarm or SOS for silent replay. Browser installation and notification support require physical platform checks.

## Implemented hub paths

Windows registers networkCamera through service.radio.registerCamera. POST /api/watch/camera accepts local examiner connect, read, arm and stop only. Disarm uses the existing PIN route. GET /api/watch/incidents is examiner-only. The FFmpeg child reads a channel over stdin (in memory unless the owner explicitly saves it under Windows DPAPI), emits one BMP stream, and supplies the exact same pixels to the authorized preview and localVision. Only metadata enters Mongo. Idle previews expire after 30 seconds. Armed RTSP monitoring survives browser closure. Decoder retry backs off to 12 seconds. Tests create a replay-only service.

scripts/windows/runtime.ts show() owns networkCamera and localVision and closes both in a finally block around runWindows(). This also covers early returns during package checks. The app uses the existing launcher, private database and automatic tray path. The dedicated package test uses an isolated temporary database.

apps/web/src/NetworkWatch.tsx reads authenticated no-store frames. GateEditor.tsx edits normalized geometry by pointer and keyboard. The hub retains geometry while armed. Closing the page discards its in-memory preview. A reopened local authorized client obtains the active geometry.

The same gateTracker runs after ONNX on network, foreground and tray capture paths. Browser capture applies tileSource before letterboxing. The worker returns only body coordinates and scores to the private binding. Gate pulses include trackId, ordinal and confidence. The server deduplicates per watch, track and entry ordinal. An independent loss incident does not erase an earlier intrusion. Two fresh pulses at least 500 ms apart recover video. Generic presence and motion stay quiet under the directional policy.

WatchState.response is the response phase. WatchState.feedLost stays independent. A visibility incident within the createWatch correlationMs window links to the same watch and source intrusion. Mongo retains related IDs, attempts and first human acknowledgement. Evidence links are opaque references, cleared on removal.

apps/server/src/homeowner.ts mounts /home on loopback and an optional private HTTPS listener. The standalone listener only mounts homeowner routes. Origin-checked JSON actions require a same-site HttpOnly device cookie. Mongo stores a digest and expiry for each grant. Local examiner can issue, cancel or revoke. Windows Forms reports power every 1.5 s via launcher stdin with 3 s debounce. Authenticated browser reads cannot renew an idle RTSP preview.

apps/web/home is the shared homeowner bundle under /home/. It uses the same gate editor and core contracts. The generated service worker allows only hashed assets, the app shell, manifest and icons. No commands, frames or private data enter Cache Storage. Lab state is local and cannot call dispatch. The old simulator stays intact.

Android reports only event IDs whose corresponding notifications were observed in its active notification list. The Windows listener limits batches to 12 recent laptop-origin events and deduplicates stored receipts. Earlier clients retain their previous wire format.

The same Windows runtime serves both builds of the web workspace. Its isolated --check runs homeowner pairing, sampled lab and revocation before legacy checks. The RTSP browser probe uses a separate homeowner context after local setup closes.

scripts/entry-evaluation.ts supplies labelled synthetic observations to independent replay watches. Only the directional policy calls gateTracker. All policies use createWatch, an in-memory event sink and a virtual clock. The harness is outside the distributed hub and PWA.

Home captures the watch ID when the PIN sheet opens. It invalidates the dialog if the watch changes and submits the captured ID for server validation. An arm prompt closes when the camera becomes unavailable. The modal title supplies its accessible name.

The [examiner guide](evidence/entry/examiner.md) diagrams the hub, browser and independent camera, power and laboratory transitions. The isolated preview uses the same runtime and data contracts as Session 2.

The separate tracking study supplies the same foot positions and optional box heights to both trackers. Expected track IDs derive from initial observation order. All inputs are synthetic.

RTSP, foreground and tray gateTracker inputs include normalized detection height. Minimum-cost one-to-one assignment considers predicted position, displacement, age and log scale. Up to 12 observations and 64 recent tracks. Face cap remains two. Fast approaches may interpolate crossing time after two outside samples.

BrowserAccess generates QR in the local console. A 256-bit URL fragment is removed immediately, consumed once and bound to an in-memory claimant proof. Match displayed digits and approve locally within 90 s. Grants use the existing browser cookie and Mongo expiry. Removing a grant denies subsequent API calls. A trusted HTTPS endpoint can use private LAN or opt-in Tailscale CLI setup.

Camera setup remains on the loopback examiner. User-selected interface sends one WS-Discovery probe. Response IDs and IPs are checked. Media1 capabilities, profiles and stream lookup use a UsernameToken digest. The preview address stays in memory unless the operator chooses encrypted CurrentUser DPAPI storage. One saved stream can be reopened or forgotten.

The PWA uses React.lazy to reuse Plan on the secondary practice route. The service worker stores its static assets only. Hub settings display device status and install steps. The sound selector controls the actual arm request.

Versioned academic outputs use separate scripts and the archived CSV inputs. results.json retains normalized file hashes. Packaging allowlists only the reviewed runtime, debug APK, public test data and guides. No database, credentials, snapshots, certificates or face profiles are copied.

The release bundle is independent of the source checkout. It contains the self-extracting Windows executable and a separately labelled Android debug build. The Windows runtime depends on Chrome or Edge. Earlier builds through Session 3 needed a separately installed FFmpeg. The WiFi edition includes the decoder. No browser-origin credentials or database are shipped.

Windows WiFi edition • build-time allowlist in decoder.py verifies the upstream archive. Runtime selects decoder/ffmpeg.exe by absolute path, credentials remain on stdin.

lan.ts generates a unique transient Windows CNG issuer and 365-day server certificate with IP SAN. The issuer key is discarded. Only the public .cer goes to the phone. DPAPI protects the server key. The HTTPS listener checks local subnet and matching adapter. Existing managed HTTPS and overlay remain optional. Wi-Fi rejects laptop browser codes.

ScanInvite.tsx lazy loads jsQR for an explicit in-app scan. Only a same-origin /home/#join invitation is accepted. Capture stops on backgrounding, cancellation, match or timeout. The Windows hub retries unavailable saved Wi-Fi setup every 30 seconds.

The WiFi package includes the lazy scanner chunk, per-component notices and the shared decoder with its LGPL v3 license. The release allowlist excludes generated keys, profiles and certificate files.

The packaged hub extracts a hash-versioned runtime under the user profile. The verifier checks the decoder with a generated frame in an isolated data directory. The Android debug receiver remains independent of the browser.

An approved remote browser claims a Wi-Fi input through /home/api. POST /home/frame accepts only origin-checked, device-bound, sequenced RGBA up to 416 × 416. The hub constructs its own BMP, 96 × 54 luminance baseline and 416-square inference sample. Frames are transient. One watch and existing event/incident paths are retained. Optional evidence uses the shared Windows encrypted photo store.

PhoneCamera.tsx requests video only on explicit launch. One upload in flight at a time, maximum target five samples per second. A fresh hub preview is displayed to the sender and authorized viewers. Only the source can arm this stream. Backgrounding releases the physical capture. Reopening requires a deliberate resume.

While disarmed the existing local setup window obtains a short-lived preview through its authenticated Windows binding. After arming it uses NetworkWatch and the same single watch service as CCTV. The Windows package self-check connects over loopback with a fresh issuer and one synthetic image.

The granting browser session and current stream identifier are checked separately. Revocation denies later uploads. The client stops its media tracks on denial, backgrounding or logout. No frame is sent to the offline cache.

Release boundary • Relay Home Phone.exe hosts both the homeowner camera controls and Windows inference. A paired browser needs no APK. Optional native Android receiving and the existing CCTV connection remain independent paths. The packaging check verifies both phone UI and server code in the same payload.

Development-only scripts/caviar.py verifies public input hashes and reads manual per-person boxes. scripts/caviar-inference.ts decodes one of five frames by index, uses the production 416-pixel CPU person detector and projects feet. No camera service, identity inference, Mongo or dispatch is involved.

CAVIAR reference events use full-rate contiguous manual IDs from x ≤ 0.45 through 0.55 or mirrored. Only anonymous foot positions go to gateTracker at 5 Hz. Compare one-to-one events per direction from −400 to +1600 ms against their labelled midpoint times, maximizing matches before minimizing absolute delay.

gateTracker measures dwell outside the jitter band and tests the exact observed segment moving from the line or outside to inside. A new inward crossing replaces a tentative intersection. The Windows network and phone source calls interrupt() on loss. It clears track continuity and preserves the ID sequence used by server deduplication.

The Phone-Tracking archive includes three frozen CSVs, research notes and input fingerprints. Only aggregate event times and counts leave the local study cache. The one-click runtime contains the same tracker for all directional video paths and no research inputs.

Overnight check in scripts/windows/night-check.ts monitors authenticated native Android polls for eight hours with a 15 s maximum gap. It does not measure camera availability, notifications or accuracy. A camera soak needs separate feed-state observations.

A development-only raw proposal cache permits exact paired comparisons without changing CPU weights. Existing detector outputs stay at .48 and tracking at .50 for baseline. Use separate replay service instances for concurrent virtual cameras while retaining one active watch per production hub.

VisionReply.support supplies suppressed independent 0.20–<0.50 body proposals to trackingFeet. Existing bodies at ≥0.48 stay unchanged. Only qualified external approaches can use a weak observation, with a 0.12 cost penalty and 1250 ms maximum since last strong detection. Weak positions cannot spawn a person or confirm an entry. One-to-one assignment retains the 12-observation limit. Preview counts, face, posture and visit logic never consume the support array.

The same bounded trackPaths function evaluates strong-only and assisted assignments. Corresponding crossing confirmations consume one another one-to-one within 1250 ms. Same-hypothesis people remain distinct. Fallback track numbers use a separate namespace. Interruption flushes both histories and pending pairs.

scripts/crowd-audit.py independently counts interval matches with two sorted lists. The frozen CSVs store only virtual crossing times and counts. No images, user credentials or biometric samples are included.

27 Dec • Developer-only scripts/cctv.ps1 prepares pinned MediaMTX and attributed sources. scripts/cctv-check.ts connects isolated replay hubs through the production camera API, decoder, CPU worker and MongoDB. Loopback delay relay and publisher interruption exercise liveness. Collect event links throughout the run because UI history is bounded. scripts/cctv-report.py exports scrubbed summaries.

27 Dec • scripts/crowd-box-audit.py operates offline on cached proposals and hash-checked manual XML. No runtime labels, identities or scoring thresholds enter the product. Both tracker variants use identical strong boxes.

27 Dec • Detector experiment uses separate processes and a private working directory for Tiny. The Windows server, production model file and public PWA remain unchanged.

27 Dec • scripts/cctv-resources.py takes Toolhelp snapshots and reads process counters for only the calling Node harness and its children, excluding the helper itself. No WMI, extra service or Python package. Failure to measure, missing samples or stale analysis outside the planned interruption fails the report.

27 Dec • The Hannover development tools process a fixed sample from a public ZIP via HTTPS byte ranges, verifying pinned directory and label digests, image CRC, dimensions and detector checksums. They call production personBoxes offline. No server or PWA changes.

27 Dec • Nano stays the production detector. Shared Windows worker and normalized geometry remain unchanged. Tiny and associated model loading exist only in the offline study. See [comparison](evidence/entry/detector-study.md).

27 Dec • The codec study runs offline on the exact encoded test files. It uses source time and the bundled decoder, 6 Hz sampling and production detector/association. Live RTSP independently verifies transport, worker, incident storage and recovery.

27 Dec • The local Crowd archive includes detector and camera reports. Development tooling, raw footage, databases and test models stay outside the one-click runtime. Simultaneous RTSP tests use independent replay hubs. One active camera per homeowner hub remains the design.

27 Dec • The 52-member allowlist adds sanitized performance reports and paired offline comparisons. The tested executable is unchanged by the developer-only studies and still uses Nano. Prior Phone Tracking release remains available separately.

27 Dec • Review continuation retains Windows headless inference and shared web/native contracts. Evaluate accelerated inference in isolation, preserve CPU and disarmed restarts. Keep secure setup and electrical module intact.

Review • Person inference can opt into DirectML via RELAY_PERSON_PROVIDER=dml:N. Default CPU remains. On creation or execution failure retry on CPU and remain there for the lifetime of the worker. Alternate 640-pixel weights are isolated from the release.

Review • Launcher.cs places each runtime in its own unnamed Windows kill-on-close job. Restart after nonzero post-ready failure with 1/2/4 s backoff, at most three automatic retries. Automatic mode starts with no active watch. runtime.ts bounds shutdown on lost private Mongo.

The saved LAN listener closes on observed adapter loss and restores only the saved configuration. Revocation can target the saved origin while offline. Explicit managed HTTPS settings own startup and retry every 30 s until available. They never silently switch to LAN issuance.

The frozen evaluation compares Nano, S, M and dual confirmation against the same source-time tracker. M qualifies only for isolated directional integration. See evidence/entry/review-study.md.

Vision replies expose the person session provider to the local replay harness. Required DirectML runs fail if any worker returns CPU or omits its backend.

Optional directionalDetector verifies pinned M bytes before ONNX loading. RTSP and approved phone previews and directional watches can use M boxes alone. Nano retains presence, family, fall and support logic. An absent M reply selects Nano. An empty M array means no directional boxes. Source changes interrupt associations without recycling track IDs.

Launcher and recovery fixture share RuntimeArgs. The fixture validates the quoted sign-in command, relaunches a new --auto process outside the installation directory and requires a clean disarmed hub with the prior database.

MediaMTX regression uses separate loopback ports for Grenoble and standard checks. Each one-click run owns a unique report directory. Stop frame intake, await the last analysis and close the worker before verifying totals. Reporter rejects unanswered samples and inconsistent provider counts.

Night validation reads the official training annotations and preview MP4s separately from the hub. Map the one-based 1920×1080 labels onto the hub input. No training or runtime dependency.

Crops, remapping and the 32-point option are research only. Production gateTracker retains 12 points, wideInput defaults to full view and 25 Hz CAVIAR timing is unchanged. Night reference extraction accepts 30 Hz.

The experimental tracker can use an image aspect ratio to compare displacement with apparent height. Omission preserves original matching. Only enable a production path after its full regression gate.

The movement-bound experiment remains opt-in within the scoring harness. Both RTSP and approved phone streams keep the existing tracker and box limit.

A shared personLimit controls model suppression, default gate capacity and coverage labels. RTSP and phone analysis hold a limited flag for three seconds from the last full result. Camera reset clears it, unavailable analysis overrides it. This status has no effect on alerts.

Test-CCTV-GPU.cmd scopes overrides to the development runner. scripts/cctv_gpu.py audits the exact raw and sanitized run after cctv-report.py. Production defaults are unchanged.

Every 30 s managedPhone validates the configured key pair, leaf validity, hostname and local binding. On change it drops pending invitations, closes the listener and reuses the same configured origin after valid recovery.

scripts/personpath.py verifies pinned archive ranges and selects exact source indices at the annotation cadence. No input or dependency enters the shipping app.

--personpath reuses night-study inference and motion-score replay. Grouped FFmpeg selections follow the published frame indices. Clipped-foot handling is study-only.

localVision tracks consecutive hard sample failures across worker replacements. After two, child-only CPU overrides last for that supervisor lifetime. A successful analysis resets the pre-fallback count. Intentional close does not count.

Half-hour measurements cover two simultaneous isolated production pipelines, separate publishers and private databases. Resource values are combined process working sets and CPU intervals, not VRAM or per-model power.

cameraGateTracker wraps the baseline on live laptop, browser, RTSP and phone paths. Explicit full-height geometry moves clamped Nano feet one epsilon inside the image. No changes to other zones, confidence, dwell or M. Shared GateTools flips the preset and restores previous geometry.

Night-track protocol evaluates a postprocessor of existing model output separately from gate and household classification. No new detector dependency.

personTracks assigns strong boxes first using predicted centre and relative height. A weaker current observation can follow a free established track but cannot update its velocity or lifetime.

DESIGN_SYSTEM.md defines one shared responsive PWA with local typography, semantic CSS tokens, full-frame camera geometry and lightweight compositing. Preserve headless Windows and native Android.

Hub previews return a separate tentative array only for current healthy frames. No temporary track labels, storage, extra inference, counts or alert changes. Source changes and interruptions clear association.

The single homeowner PWA uses locally bundled Inter with the OFL in static assets. Live backdrop and foreground share the current in-memory bitmap. Only the uncropped foreground anchors coordinates. Clear mode removes its overlays and backdrop. The service worker remains limited to immutable app resources, never camera pixels or API responses.

Research replays use one isolated MediaMTX loopback route per source. The optional --night path checks the recorded H.264 preview and actual PWA. HTTPS fixture preparation uses asynchronous FFmpeg and Python so network callbacks can keep running. Production inference and alert logic unchanged.

The foreground network camera requests updates after 350 ms while visible on Home, except with data saver. Keep the 1100 ms default and 6000 ms hidden interval. No duplicate stream or inference requests. CPU Nano remains the fallback. RTX 4050 M is optional and evaluated separately.

The development-only CPU contention runner starts independent RTSP and HTTPS loopback hubs, samples their Windows process tree and requires 20 s of shared night-video time. --slow-worker adds a response-time floor only after actual CPU inference.

Academic priority • Prefer the existing PWA and protected Windows hub. Evaluate local residential video with an isolated offline replay path. Never upload the hall recording or let recorded observations trigger emergency actions.

CPU test profile reuses person.onnx with 60 recorded 416-plane inputs at 165 ms cadence and paired thread counts. No new application dependencies.

Camera preview serves one matching analyzed frame for at most 500 ms with its timestamp. On expiry fall back to fresh video without unmatched coordinates. Preserve latest decoded sequence for FPS accounting. Private Node IPC uses advanced serialization with RGBA Buffers. Browser API stays string-only. Nano CPU uses one thread. GPU profile unchanged.

secondView uses an independent in-memory Nano association. Match an unambiguous current weak M proposal to a current Nano detection with two prior matches. Clear on reset. No secondary identifier goes to the client.

28 Dec • Local hall analysis runs the existing CPU Nano in a separate offline process at 5 Hz. The PWA reads selected local blobs, checks 4 MiB SHA-256 block fingerprints and applies shared directional tracking. The media CSP permits local blob playback. No recording endpoint, account, upload or incident route. Fingerprints detect wrong files, not report authenticity.

Open-Exam-Lab.cmd → scripts/exam-lab.ts serves allowlisted built PWA assets on a random loopback port with a static-only policy. A local page marker mounts the same LabTools component without App, API calls, device storage or service worker. Production entrypoints and authorization unchanged. The file picker opens this route after analysis.

29 Dec • The original pure perimeter state transitions now live in packages/core/src/perimeter-simulation.ts. apps/server/src/perimeter.ts re-exports them. Practice runs these transitions one observation per simulated second and calls assessPerimeter on the observed prefix. Back removes the latest step. Only virtual residents and room alarm state reach Plan. The lab has no new delivery path.

29 Dec • The development harness measures decoded FPS using decodedSeq. New reports also carry previewSeq and waitMs. Strict GPU checks reject absent serials, mismatched pixels and previews older than 500 ms. Legacy evidence retains its original checks.

29 Dec • scripts/exam-rehearsal.ts reads the published cue boundaries, pins the PP63 hash, runs the CPU hall pipeline and drives the existing offline lab. Archived alert receipts and counterfactual checks run in Node. No additional server or household database.

29 Dec • The existing PWA Results view keeps CPU and delayed profiles for both revisions. Night changes units explicitly between person observations and directional events. No network requests or live data feed the comparison. scripts/academic-audit.py verifies native Office tables against frozen CSV and receipt evidence.

29 Dec • The existing Results lazy bundle reuses smokeDecision from @relay/core. Its argument type now states the two fields it always needed (seq and smokeIndex). No change to the incident rule. The four anonymous readings and two rounded test receipts live in alert-study.ts. The altered and missing samples cannot inherit any measured receipt.

29 Dec • Separate frame health at selection from paired response age in the test coordinator. The offline diagnostics read only local counters after completion. They do not change the scheduler, reclassify observations or suppress degradation.

29 Dec evening • Review-Hall.cmd starts the existing local CPU pipeline and opens only the offline recording route. Recording scores the full input with ordered, single-use crossing matches. The worksheet records incomplete coverage before reveal. No changes to runtime, data retention, dispatch or pairing.

29 Dec • RTSP now submits a finished decode immediately, coalesces intermediate frames during one in-flight analysis and schedules the newest available frame on completion. Phone scheduling remains separate. Source reset wakes waiting readers and invalidates prior results. No marker is healthy unless the exact analyzed bitmap is selected within 500 ms. A shared 180 ms reader timer can await work, without blocking the watch. Test counters keep decoded throughput distinct from preview serials.

29 Dec • Optional -Concurrent runs an actual x264 transcode to null alongside the two independent RTSP hubs. Each resource record also samples encoder CPU time and frame progress. The isolated controller and product contain no background stress process.

29 Dec • The examiner route separates the three source modes, interactive electrical and perimeter simulations, local recorded review and read-only measured comparisons. See deliverables/academic-29/VIVA.md for the viva mapping.

29 Dec • scripts/windows/rtsp.ts prefers pending analysis when a newer frame exists and the old result exceeds 320 ms. The same shared 180 ms maximum wait applies. After base64 encoding recheck exact image identity and 500 ms age. No change to detection, phone controls or alarm thresholds.

29 Dec • BrowserAccess shows first-time certificate help and expires invitations on the existing hub schedule. PWA polling pauses during proof exchange. Only a device with publish permission mounts the hidden media element. Shared Lab and Results routes retain the same controls and input model.

29 Dec • The academic ZIP contains a separate Windows hub and the shared offline PWA assets. The offline launcher uses bundled Node on IPv4 loopback with static GET only. Offline/hall.cjs loads bundled FFmpeg, CPU Nano and ONNX, writing private .relay.json under LOCALAPPDATA/Relay Home/Recorded reviews. No new frontend or public listener. See scripts/academic-archive.py and scripts/release-check.ts.

29 Dec • RC1 acceptance covers independent production RTSP and HTTPS replay paths sharing CPU resources. The optional injected worker delay exists only in the test harness. No change to protection logic or shared mobile UI architecture.

30 Dec • The same single-phase simulation rejects negative RMS values before evaluating resets. The electrical display now separates elapsed time since fault inception from time into the current step. The four-cycle time axis adapts with frequency.

30 Dec • Connected PWA SOS returns the hub’s initial status on every tab. An offline examiner lab remains separate and cannot dispatch. The phone publication capability gates capture and the connection notice clears on camera failure or start. The Android native event link differs from PWA video sharing.

30 Dec • RC3 contains the exact tested RC2 executable and 137 identical Offline files. Separate headless local hub and loopback presentation mode need no OpenAI runtime, subscription, keys or developer PATH. Archive assembly validates handout references and hashes. External developer-source links are optional.

1 Jan 2027 • Home navigation uses current static HTML without credentials and a four-second network deadline. The versioned offline install remains the fallback on fetch failure. Cache policy for hashed resources, frames and APIs is unchanged.

1 Jan 2027 • Whole frame motion is a non-directional motion watch with exact unit rectangle. The shared 96×54 sampler estimates bounded exposure shift from median differences and compares twelve 24×18 tiles at 8% over at least 600 ms and three readings. The reported fraction still measures the whole frame. Face and person inference remain independent. The publisher can request localPreview on read to omit return pixels only for its own stream. Desktop reads do not extend a phone lease.

1 Jan 2027 • One ClipReview.tsx component serves the paired PWA and Windows security home. The browser owns the File URL, decoded frames and timeline. Local rule checks use the existing detector. Optional AI takes one padded 416-square RGBA frame per 200 ms of video at /home/review (approved cookie, no family) or /api/review (local examiner, optional consent). The separate worker uses relative recording time and the existing Nano worker, visits and posture. Authenticated frames cannot arm, alert, save evidence or enroll. Reject live watch conflicts, interleaving discontinuities, arbitrary files and stale grants.

1 Jan 2027 • The same one-click launcher serves both recording entry points. AI is optional for local area checks and required for inward tracking. The isolated exam lab has no review endpoint. The official hash-bound .relay.json scoring path stays independent. No new database, startup service or native UI.
