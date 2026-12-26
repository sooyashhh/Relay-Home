# Relay Home progress

Baseline checks recorded in TEST_RESULTS.md. Next fix Windows worker types and exercise loopback RTSP decoding.

27 Dec 2026. Session 1 started at 8f76e06. The public 1.14 baseline has live inputs, position-independent person alarms, region changes and a latched feed fault. First checkpoint is the baseline and recovery path. See HANDOFF.md.

Windows compilation now passes. Android project exposes three older type problems. Split recorder data from DOM code, preserve the React Native monotonic clock and guard timer cleanup. Next repeat npm.cmd run typecheck.

Typecheck and lint now pass. A public-domain image through loopback RTSP produced a person score of 0.92588. Next implement normalized directed gate tracking, one incident per entry and explicit healthy pulses for recovery in packages/core/src and apps/server/src/watch.ts.

Architecture update, 27 Dec. Continue Session 1 with Windows as the headless processing hub and apps/web as the primary mobile-first homeowner UI. Preserve native Android and one-click startup. Implement RTSP independently of any browser via the authenticated service. Next check gate and recovery tests, then service + worker + browser fixture.

Checkpoint “Track confirmed inward crossings and separate camera faults from alarms”. Baseline strict builds restored at 5a2b98e. Gate tracker, typed observations, Mongo incident records, duplicate suppression, Android route and fresh-frame recovery implemented. Next • Implement scripts/windows/rtsp.ts with one headless decoder and authenticated hub controls. Test FFmpeg → worker → registered API → gate event with the cached .relay-cache/rtsp27 fixture. Then integrate shared web preview.

ca2c08a passed. Headless RTSP implementation now in scripts/windows/rtsp.ts. Next add scripts/rtsp-check.ts to test authorized API access, real CPU inference, loss/reconnect and no browser dependency. Android debug build running in .relay-cache/android27.log.

Checkpoint “Run a headless RTSP watch through the local Windows worker”. Baseline 5a2b98e and gate service ca2c08a. See ARCHITECTURE.md for routes and setup. Next • Add apps/web/src/NetworkWatch.tsx and GateEditor for shared web preview, touch and keyboard polygon and line controls. Check Playwright at 390×844 and 1366×768 via scripts/rtsp-check.ts. Extend compatible foreground sources.

Shared web controls now build and typecheck. scripts/rtsp-check.ts --browser running. Next inspect .relay-cache/rtsp27/{setup,mobile,desktop,armed}.png, then reuse GateEditor with PeoplePanel and the Windows background worker for webcam and capture tiles.

Checkpoint “Share a responsive camera setup and gate editor across web clients”. Headless RTSP worker cf7e5a6. In-progress PeoplePanel.tsx adds gate callbacks for the next slice. Next • Wire PeoplePanel callbacks to Watch.tsx and scripts/windows/background.ts. Test with npm.cmd run test:watch and test:tray after rebuild, repeat RTSP browser test and verify Windows candidate.

Foreground and tray entrance integration builds, lints and typechecks. Next scripts/gate-check.ts replays labelled person boxes over generated video, checks both camera owners and UI. Run npm.cmd run test:gate, npm.cmd run build:windows -- --candidate and npm.cmd run test:windows -- --candidate in isolated check mode.

Checkpoint “Apply the shared entry gate to foreground and tray camera watches”. Prior web and RTSP controls d12d1bf, cf7e5a6. Reproducible guide evidence/entry/hub-camera.md. Next • Collect npm.cmd run build:windows -- --candidate and npm.cmd run test:windows -- --candidate from .relay-cache/candidate27-*.log. Verify candidate digest, private startup and original release preservation. Reconcile all memory files.
