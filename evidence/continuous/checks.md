# Relay Home 1.3 | Continuous monitoring checks

Tested 22 December 2026 on Windows x64 and the project Android 15 emulator. This is a set of functional checks. No overnight or continuous 24-hour trial was run. Physical Android hardware, home router, Windows sign-out and speaker output remain unverified.

## Demonstrate it

1. Open Relay Home. Choose **Theft watch** in the private window. Enable a camera only where permitted. For a desk test, centre a patterned book and choose **Valuable**. Enable **Keep watching in the Windows tray** before arming with a temporary PIN. Hold still during the camera handoff.
2. After **Windows tray watch** appears, close the two windows. Remove the object, wait several seconds and reopen the shortcut. Check the latched alert and timestamped event, then disarm. Do not exit the tray during the test.
3. In a separate trial, pair Android over the same trusted Wi-Fi using [START-HERE](../../START-HERE.txt). Repeat with the phone screen locked. Then try Android as a standalone camera using **Always on**. Keep it stationary and powered.
4. Review the controls in [Windows](settings.png), [narrow dark view](settings-dark.png) and the [reopened alert](reopened.png). On Android see [home](home.png), [dark mode](phone-dark.png), [connected receiver](connected.png), [linked camera](armed.png) and [phone-only motion](standalone.png). The linked screenshot also shows an earlier laptop notification. Camera scenes in these checks were generated.

## Recorded outcomes

| Check | Observed result |
| --- | --- |
| Installed Windows shortcut | Two visible Chrome windows, first launch in about 13 s. Both closed cleanly and the database exited 0. |
| Windows startup | The installed sign-in command opened the tray with no initial browser. The same shortcut reopened both windows through the running instance. The current-user startup entry was read back. No Windows logout was performed. |
| Background laptop watch | A generated video changed after both pages were closed. The detector recorded a change, stayed healthy beyond the heartbeat deadline, then accepted PIN disarm after reopening. The separate [Acer trial](../mobile/field.md) used the earlier foreground path. |
| Protected network pairing | The Android emulator contacted the host through its virtual network alias without a reverse mapping. The compared TLS identity and one-use code succeeded. Tests covered five failed attempts, unauthorized requests, sensor consent, event scope, restart and revocation. No listener was opened on the user's LAN. |
| Receiver | Controlled changed and lost events generated separate Android notifications while locked. The receiver warned when the listener stopped and recovered without another code. |
| Linked camera | The app activity was absent after removal from Recents. With the display off, Android reported an active camera client and the server received heartbeats past its loss deadline. Reopening and PIN disarm worked. |
| Independent camera | An unpaired emulated front lens in Entrance mode delivered motion and the frame counter advanced from 33 to 124 across an interval including 14 seconds with the screen off. Incorrect PIN was rejected. The correct PIN stopped monitoring. |
| Android reboot | The enabled Wi-Fi receiver restarted and delivered a new movement notification before the app was opened. Camera capture did not restart. Forgetting the laptop stopped the listener. |
| Regression | 41 automated tests, TypeScript, lint, browser camera and 3D views, USB pairing, launch, continuous viva, isolated EXE in Chrome and Edge, automatic startup check and dual-ABI APK verification passed. |

## How to reproduce with the prepared development tools

Run in the project root with project dependencies, MongoDB, Windows build tools and the project SDK. Use a new profile suffix and a dedicated emulator. The reboot command below restarts the guest. It does not restart the PC.

```powershell
npm.cmd --offline run build
npm.cmd --offline run test
npm.cmd --offline run typecheck
npm.cmd --offline run lint
npm.cmd --offline run test:watch
npm.cmd --offline run test:tray
npm.cmd --offline run test:launch
npm.cmd --offline run test:viva
.\scripts\verify-apk.ps1 -Apk deliverables/android/RelayHome-1.3-guard.apk
.\scripts\start-emulator.ps1 -Headless -FreshName guardtrial -EmulatedCamera
& .\.relay-cache\android-sdk\platform-tools\adb.exe -s emulator-5580 install -r deliverables/android/RelayHome-1.3-guard.apk
npm.cmd --offline run test:continuous -- --reboot
npm.cmd --offline run test:mobile
npm.cmd --offline run test:standalone
node scripts/windows/verify.mjs
```

For a physical trial keep the test PIN private. Verify a real handset on the same home router, the actual default webcam in Windows background capture, device lock, a full night on power, recovery after router loss, delayed notification handling, thermal behaviour and battery use. Measure missed events and false alarms independently. Confirm the startup checkbox after an actual sign-in.

Android restricts starting a camera service from boot. Start camera capture while the app is visible. See [Android foreground service types](https://developer.android.com/develop/background-work/services/fgs/service-types) and [user-initiated stopping](https://developer.android.com/develop/background-work/services/fgs/handle-user-stopping). A force-stop, stopped service, sleeping computer or network isolation can prevent delivery. There is no cloud fallback or emergency dispatch.
