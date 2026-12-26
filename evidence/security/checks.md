# Relay Home 1.6 | Everyday security

Checked 22–23 December 2026 IST. The Android runs used a dedicated Android 15 virtual device. The physical phone, home router, overnight endurance and actual Windows sign-in still require a field test.

## What to open

On Windows use **Relay Home Security.exe**. The desktop shortcut opens [Home security](home-light-1366.png). Choose **Set up camera** to watch a doorway or valuable, **Pair Android** to connect a receiver or **Open simulation** to show the resident dashboard and private 3D controls. See [dark mode](home-dark-1366.png), [narrow width](home-light-390.png) and [narrow dark mode](home-dark-390.png).

Install **RelayHome-1.6-security.apk** on a compatible Android phone. Start from [Security home](android-home.png) or [dark mode](android-dark.png). Choose **Set up camera** for phone monitoring or **Pair over Wi-Fi** for [laptop alerts](android-address.png). The USB viewer and foreground camera tools remain under **Open simulation**. The Android package is a locally signed development build.

## Physical phone checklist

1. Use a trusted home network. Leave the laptop powered with its lid open. Record the phone model, Android version and usual battery policy. No USB debugging is required for manual wireless pairing.
2. On Windows select **Pair Android** and **Show pairing code**. On Android enter the laptop address and select **Check laptop**. Compare all six identity groups. If they match, enter the temporary code and select **Match and pair**. Allow notifications. Keep these values out of reports and screenshots.
3. Wait for **Phone connected**. Swipe away the Android app and lock the phone. Select **Send test alert** on the laptop. Verify a single labeled test notification on the phone. Record the confirmation time. It includes time until a later authenticated poll reports the notification in Android's active list. It does not establish speaker output or that anyone read it.
4. For a separate real camera test, choose **Set up camera** on Windows. Aim a permitted stationary camera at a patterned object. Enable the tray watch, set a temporary PIN and arm. Wait for calibration. Close the window, remove the object and check the locked phone for a single change alert. Reopen the shortcut and disarm. Test camera interruption separately. Record false positives or misses. No photos, PINs, pairing material or device identifiers belong in this record.
5. With the laptop still running, temporarily turn off Wi-Fi on the test phone. Confirm the disconnect warning, generate a permitted camera event while offline, then reconnect. Look for the missed event once. Disarm. Use **Disable Wi-Fi** on Windows to revoke access. Confirm that the old receiver sees no new events. Pair again before the overnight test.
6. Select **Overnight check** and **Start check**. Leave both devices powered and on the trusted network. Keep the phone locked. You can close the Windows window while the tray stays running. The app requests that Windows stay awake during the check and releases that request when it ends. The user can stop the check. Do not exit the tray or let the laptop sleep.
7. Reopen the desktop shortcut after eight hours. Record the elapsed time, count, longest gap and result. Send another labeled test and verify it on the locked phone. For camera endurance, separately document which camera was armed, its feed interruptions, and actual alerts. A connection check alone cannot demonstrate camera operation or guaranteed protection.

## How to read an overnight result

Only authenticated status polls from the paired phone count. The expected interval is about three seconds plus request time. A full eight hours with no gap over 15 seconds is required for **8 hours complete**. A service restart or dropped hub interrupts an active run. A deliberate stop has a separate state. The report is saved to `%LOCALAPPDATA%\Relay Home\night-check.json`. Starting another check replaces the previous report. The report contains times, counts and state only. The Wi-Fi listener operates independently of the four-hour dashboard login. Reopen the shortcut to renew a dashboard session.

## Automated evidence

The package was installed over 1.3 on the project emulator. Both releases use the same signing certificate. The emulator had emulated camera inputs and connected to a laptop loopback TLS listener without USB port forwarding. Tests granted permissions in the guest. No public listener or firewall change was needed.

| Observation on the upgraded guest | Result |
| --- | --- |
| Test alert with the phone locked | Active notification confirmed in 7.143 s including polling. No incident created. |
| Item change and camera interruption | OS notifications observed at 3.248 s and 3.262 s including polling. |
| Short monitoring sample | Four authenticated check-ins. Maximum gap 3.536 s. Intentional host shutdown recorded an interrupted run. |
| Disconnect and recovery | Warning at 15.114 s. A motion event that ended during the outage was observed 3.257 s after reconnecting. |
| Background phone camera | The activity was absent after swipe. The linked camera and receiver stayed active with the display off. Reopening and disarming stopped the camera. |
| Guest reboot | The receiver posted a fresh alert before opening the app. Camera remained disarmed. |
| Revocation | Access warning observed after 5.498 s including UI polling. The next movement stayed absent during the 7.5 s check. Unpair succeeded. |
| Independent phone camera | Frame counter advanced from 36 to 130 across the screen-off check. Incorrect PIN rejected, correct PIN restored standby. |
| Separate USB and foreground path | The emulator received UI and OS notifications for item change and camera loss. Local rear camera and linked front camera worked. The foreground camera stopped in background as designed. Disarming succeeded and the test restored the original port mapping. |
| Windows desktop | The installed 1.6 shortcut opened exactly one Home security window. App and database exited cleanly. Versions 1.0 through 1.5 remain available for rollback. |

The unit test uses a sequence of 9,600 timestamped readings to verify the eight-hour boundary. This is a calculation test only. The desktop and Android functional runs lasted minutes.

### Visual checks

At 1366 × 768 and 390 × 844, light and dark layouts kept camera setup, phone pairing and practice mode separate. The second pass adjusted the dark camera button contrast. At 720 × 1600 on the Android emulator, the two primary actions and the simulation link fit on the first screen. Removing a redundant status bar override restored readable time and battery indicators when opening the pairing form.

### Reproduce on the prepared Windows workspace

- Run `npm.cmd --offline run build`, `typecheck`, `lint` and `test` using the same npm command prefix. Run `test:recording` for the real history service outage, restart, delayed HTTP reply during a smoke incident, priority warning and offline reload.
- Run `node scripts/windows/build.mjs` and `node scripts/windows/verify.mjs`. The isolated executable verification uses Chrome and Edge, an occupied default port and a test-only loopback listener. It checks one initial window, pairing confirmation and cancellation, camera off, simulation opening both roles, recorded replay, automatic tray launch and clean shutdown.
- Use `scripts/build-android.ps1` and `scripts/verify-apk.ps1`. Start a fresh dedicated RelayHome35 guest using `scripts/start-emulator.ps1 -Headless -FreshName uniqueName -EmulatedCamera`. Install only on emulator-5580. Run `npm.cmd --offline run test:continuous -- --reboot` and `npm.cmd --offline run test:standalone` on this guest. The reboot option restarts the test guest. Do not use the automated guest workflow on a personal phone.
