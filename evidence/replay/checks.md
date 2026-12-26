# Relay Home 1.5 | Saved incident investigation

Tested on 22 December 2026. This page covers replay on the web dashboard and a separate Android receiver test. The 3D apartment reconstructs simulated readings. It stores no camera footage.

## Walk through a saved alert

1. In the examiner window choose **Free play** at 02:00, then **Open door**, **Walk in**, **Take parcel** and **+1 s** twice. Finish free play and return to routine.
2. On the resident screen choose [Run history](history.png). Open the ended trial with **3D replay**. Check the short run ID at the top.
3. Step forward to [the entry](entry.png). Open **Entry assessment** to compare the hour with the household routine. Continue to the first missing parcel reading. A single reading is insufficient to trigger the warning.
4. Play to [the warning](theft.png). The item has now been absent for three observations. The two named contacts are fictional. Choose **Parcel removed** to go back to the first missing reading. Notice how the later warning and contact records disappear.
5. Click **Back to plan** and check the same observation. Choose **Inspect in 3D**, then **Return to live**. The same interface works in [dark mode](dark.png) and on [narrow screens](phone.png) including [dark mode](dark-phone.png).

## Replay checks

Run `npm.cmd --offline run build`, then `npm.cmd --offline run test:recording` from the prepared workspace. The test creates isolated local databases, a local history process and a Chrome session. The recording ID in each capture belongs to a test run.

- Restart the test server after recording an unresolved door and shelf incident. Start a different run. Inspect the old recording from local history and the separate synced history service.
- Inspect the traffic sent by the viewer and count Web Audio oscillator nodes. Scrubbing and playback send zero commands, zero display receipts and trigger zero tones. The original run's trace list stays empty.
- Trigger a new live smoke incident during review. Verify one tone, one current delivery receipt and the option to resume at the interrupted observation. No speaker output was measured.
- After recovery, replay the smoke trial backwards. Verify the state changes from recovered to active at the preceding observation. Inject an item-change event into the separate test watch. The modal closes and the [camera warning stays visible](watch-phone.png) even at the bottom of a 390 × 844 screen. Disarm and reopen the same observation. This test uses a generated event, with audio disabled for this part.
- Stop the host, reload the same browser tab and open the [cached recording](offline.png). Offline replay depends on the same origin and retained browser storage. The Windows launcher uses a temporary browser session. Reopen the desktop app to load recordings from its local database.
- The synced-history check uses a second service on the test laptop. It does not measure Internet delivery.

## One-click Windows app

With the web build ready, run `node scripts/windows/build.mjs` using Node 22, followed by `node scripts/windows/verify.mjs`. The isolated check copied the EXE into an empty folder, reserved the default port and removed third-party tools from the child process search path. Chrome and Edge each completed a smoke trial and a manual entry trial. The resident opened the saved entry in 3D, stepped to the warning and returned to routine. Edge also recovered the previous run ID. The automatic startup check started the tray and kept the camera and windows closed. Each database shutdown released its lock.

## Android 1.3 receiver recheck

The APK is unchanged. The emulator used Android 15, API 35, x86_64, two emulated cameras and a TLS hub bound to laptop loopback. No ADB reverse connection was used. The automated test installed the verified APK, granted camera and notification permissions inside the guest, and exercised the app through its user interface. No physical camera, phone, router or firewall setting was involved.

| Event | Elapsed time in one run |
| --- | ---: |
| Item change to observed Android notification | 3.287 s |
| Camera loss to observed Android notification | 3.287 s |
| Hub stop to observed disconnection warning | 15.137 s |
| Hub restored to observed missed motion notification | 3.284 s |
| Revoked hub restarted to visible access warning | 5.369 s |

The measurements include device polling and UI inspection. The motion event started and ended during the outage. After the receiver reconnected it reported the missed event and cleared the disconnect warning.

The test swiped away the Android activity, checked that it was gone, turned off the guest display and verified active camera access, the two services and linked heartbeats. After reopening, disarming stopped the camera. Following a guest reboot the receiver displayed a fresh notification before the app was opened. The camera remained disarmed. After access was revoked the next movement notification stayed absent during a 7.5 s observation. The receiver was then unpaired.

Reproduce only on the dedicated RelayHome35 test emulator with emulated cameras and the APK installed. Run `npm.cmd --offline run test:continuous -- --reboot` in the prepared Windows project. This restarts the test guest.

## Still to verify

Repeat the [physical checks](../continuous/checks.md) on a trusted private Wi-Fi network with the actual handset. Measure locked-screen delivery, disconnect, missed event recovery, revocation, camera behavior and standby time under the phone's normal battery policy. An overnight run and an actual Windows sign-out remain open. No claim of uninterrupted protection follows from these short tests.
