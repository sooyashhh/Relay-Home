# Relay Home 1.4 | Interactive security rehearsal

Windows x64, 22 December 2026. Launch **Relay Home Studio.exe** from the extracted deliverables folder. The resident window is for projection. The private examiner window opens [Incident studio](overview.png).

## Try an incident, then change one decision

1. Select **02:00** and **Free play**. The opening observation has one person inside and one outside. Click the hinged front door or **Open door**, then select **Walk in**. The learned entry model scores the crossing. Review its input history, score and cutoff on the examiner screen. A flagged hour by itself cannot establish theft.
2. Click the [orange parcel](entry.png) or **Take parcel**. Press **+1 s** twice. The detector looks for an observed entry, increased occupancy and three successive absent readings. Compare the [examiner evidence](theft.png) with the [resident warning](resident.png). The fictional household inbox and call stay in the simulation.
3. **Close door**, then **Return parcel**. Check the recovery observation. Choose **Finish free play**. Use the [timeline](replay.png) to jump to the warning and inspect the visible evidence. Playback does not send another notification.
4. Choose **Exit replay** if needed. Select **First sign** and **Start new run from #3**. Take the parcel and return it immediately. The two runs share the same observed entry. The new run has a different ID and the absence ends before the third check. The original recording stays in history.
5. In the new run, select **Power**. Compare [normal flow](power.png) with **Outage**, then **Fault**. The virtual panel signal distinguishes the short-circuit indication from a simple supply loss. Try **Restore**. Switch to **Smoke**, click the [stove](hob.png), advance one more second and use **Clear air**. The gas and overload rules need three consecutive qualifying readings. For the fire rule, raise the heat first, then add smoke and hold for another reading.
6. After finishing, try the same entry at 18:00 and compare the entry assessment. **Return to routine** brings back the guided drills. **All trials** opens the original private experiment controls.

The 20-observation limit includes the initial reading. Each action advances one simulated second. The laptop pauses between actions. A resident can review measurements and rotate the model. Only the examiner can issue changes. The detector groups one active hazard until recovery. Start another run to isolate competing changes. A new branch is available from a completed free-play recording in the current session before its first alert. The original contacts and render receipts are never copied into the new run.

## Scope and checks

The apartment uses simulated measurements and the same detector, trained entry model, persistence and paired display path as the existing exercises. A render receipt measures a client acknowledgement. These UI tests are separate from the frozen study results. The user must enable the separate camera feature explicitly. No camera images are used in the apartment. The native Android package remains version 1.3.

From the project root with the locked dependencies installed and a local MongoDB service on port 27017, run the following checks.

- `npm.cmd --offline run build`, `typecheck`, `lint` and `test` cover the site, native type checks, validation, observations, detector decisions, role restrictions, restart, duplicate commands, alternative branches and preservation of the first recording.
- `npm.cmd --offline run test:studio` exercises paired Chrome windows, routing, floor plan, model inspection, manual steps, acknowledgements, replay, alternative outcomes and the phone-width [entrance](walk-phone.png) and [kitchen](smoke-phone.png). A 390 px browser viewport is a layout check.
- `npm.cmd --offline run test:objects` projects the world coordinates of the door, parcel and hotplate and clicks the actual WebGL surface. At 1366 × 768, compare [open door](door-open.png), [initial motion](crossing-0.png), [crossing](crossing-120.png) and [settled position](crossing-430.png). The hinge opens outwards and the smoke label leaves the stove visible. A second browser starts with WebGL disabled, reconnects during the alert and uses [the fixed plan](fallback.png) to clear the air. Orbit and 3D object picking require WebGL.
- `npm.cmd --offline run test:hands` checks the original guided controls and both themes. `test:watch` checks that a rejected PIN remains visible through two camera updates. `test:tray` closes both windows, detects a change, reopens the examiner and disarms. Both camera tests use generated video. They do not establish real camera accuracy.
- `npm.cmd --offline run test:launch` checks the separate source launcher. `test:viva` rehearses the blind unusual entry, reveal, timeline, smoke, power and return to routine.
- `node scripts/windows/build.mjs` followed by `node scripts/windows/verify.mjs` packages and checks an isolated executable with Chrome and Edge. The check includes guided smoke, free-play entry detection, saved state, startup and shutdown.

See [continuous monitoring](../continuous/checks.md) for the separate camera and paired Android workflows. No new physical Android, hardware webcam, overnight endurance or sign-out test forms part of this 3D release.
