# Relay Home 1.14 | Smart Home Security and Emergency Alert System

For installed systems, the private VPN option and examiner walkthrough see the [installed camera guide](installed-cameras.md).

## Start with a real camera

Open **Start-Demo.cmd** from the extracted project on Windows x64, or install **RelayHome-1.14.apk** on an ARM64 Android phone. The live controls are on the security home and camera screens. **Open simulation** remains the separate academic environment. All four additions use the real watch or the local emergency controls.

1. Choose **Set up camera**. Enable the laptop webcam, or select the Android lens and open **Preview lens**. Use only a scene you have permission to monitor.
2. Choose **Door**, **Window**, **Valuable** or **Entrance** for the area check. For the first two, begin with a closed opening and frame both sides of the expected path. The active profile is independent of the selected area.
3. Choose the protection profile and snapshot setting before arming. Leave **Detect people** on for lingering and repeat visits. Family matching is optional. Read the [hands-free recognition guide](automatic-family.md) before enrolling anyone.
4. Set a six-digit PIN and arm. Choose the tray on Windows or **Start background watch** on Android to continue after leaving the screen. Keep the device awake and powered. The older Android foreground camera requires its screen to stay open.
5. Use **Snapshots** on the camera device to review local stills. Use the PIN to disarm before changing protection settings. No camera opens automatically at login.

## Modes and behavior warnings

| Profile | Generic unconfirmed person | Continuous presence | Separated visits in 90 seconds | Bursts at a door or window in 90 seconds |
| --- | --- | --- | --- | --- |
| Home | Wait 8 seconds | 30 seconds | 3 | 4 |
| Away, initial default | After detector confirmation | 15 seconds | 3 | 3 |
| Night | After detector confirmation | 8 seconds | 2 | 3 |

The Home delay applies to a generic person without a clear identity. An unmatched face, group, suspected replay, camera fault or area warning does not wait for that delay. Existing door, window, item and entrance checks stay active in every profile. Profiles are selected manually. They do not use a schedule, location tracking or occupancy prediction.

**Lingering** means the camera continues to observe unconfirmed presence. It is measured across the full camera view. The system does not know why a person is there. A confirmed possible family match ends the current dwell period. An ordinary motion warning can still occur.

**Repeat visits** require a confirmed appearance followed by clear observations spanning at least 3.5 seconds before a later visit. Missed analyses do not count as proof someone left. Long processing gaps reset the visit count. Different people using the same entrance may count as multiple visits. The system does not track the identity of an unknown person.

**Repeated activity at an opening** counts separated local motion bursts in the marked Door or Window area. Each burst needs at least 10 percent of the measured region moving after a quiet interval of at least 700 milliseconds. The earlier fast disturbance and crossing checks run alongside this longer window. An obscured view, broad scene shift or stale sample resets the evidence. This can flag repeated attempts to move the door or window without requiring anyone to cross. A passing shadow, legitimate delivery or repeated visits can produce similar evidence. It cannot establish a break-in, physical damage or theft.

Events normally latch once per category until disarm. A new category can still warn. Lighting changes, obstructions, heat, operating-system restrictions and gaps in camera access can cause misses. Hands-free family suggestions never grant passage, silence an earlier alarm or disarm the camera.

## Emergency SOS

SOS is available with the camera off. It is manual and independent of recognition, arming and simulated emergencies. Tap **Emergency SOS** and choose how to send it.

| Choice | On the sending device | On the paired device |
| --- | --- | --- |
| Alarm and send | Request a repeating local tone for up to 20 seconds | Request help over the paired Wi-Fi or private VPN link |
| Silent SOS | No new local SOS tone | Same request for help. The other device may make noise. |
| Stop SOS tone | Stop the local tone | Does not retract an already-sent request |

A silent request does not mute existing camera warnings or any other sounds. The controls are visible on the sending screen. Sound depends on device volume, audio routes and system settings. Relay Home does not change the system volume.

**Laptop to Android.** The linked phone's alert service polls over the existing pinned connection. The laptop offers a pending SOS for up to 60 seconds. Android reports the matching active notification back to the laptop. **Android notification confirmed** means the notification was observed by the app. It says nothing about whether a person saw it. Notification permissions, disabled channels or a stopped service can prevent delivery.

**Android to laptop.** The phone makes an authenticated request to the paired laptop's alert service. Windows requests an SOS tone and tray notification. **Laptop service received SOS** means the laptop accepted the request. It does not confirm the tone was audible. A failed phone request is not queued indefinitely.

**No pairing or no reachable receiver.** Local sound is available if chosen. Do not assume a silent request reached anyone. An app restart or network change can interrupt an outstanding request. Use both 1.14 builds together. The optional private VPN route needs both endpoints connected. Internet camera warnings are separate from SOS. There is no SMS, police, ambulance or emergency-call integration. Use an independent emergency contact method when help is needed.

## Local incident stills

Snapshot capture is off by default. Enabling it authorizes a single camera still for each eligible category during that watch. The restricted policy excludes ordinary visits, family matches, changed items, door and window changes, crossing, lingering, suspected falls, feed interruptions and SOS. A security event can include a relative or a bystander in its field of view even if quiet family events are excluded.

| Setting | What can produce a still |
| --- | --- |
| Off | No snapshots |
| Restricted incidents only | Camera shift, obstruction, suspected replay or repeated entry attempts at a marked door or window |

The system skips expected passage events, feed loss, analysis failures and manual SOS. No continuous audio or video recording is added. A still is captured at or shortly after detection, not from an earlier video buffer. Fast movement or immediate disarming can leave an empty frame or no snapshot. An encrypted snapshot is a clue for review, not proof of identity or wrongdoing.

- **Windows** uses current-user DPAPI for locally stored incident data under the Relay Home application data folder. The private app window opens the gallery. [Microsoft's protection scope reference](https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.dataprotectionscope) explains the current-user boundary.
- **Android** uses a separate AES-GCM key in [Android Keystore](https://developer.android.com/privacy-and-security/keystore) and the app's private no-backup folder. The Android camera service can produce lower-resolution stills than the foreground preview.
- Each device keeps up to 20 recent encrypted files under normal operation, replacing older files as new ones are saved. The gallery loads one selected picture at a time. Refresh to see a recent capture. Choose **Delete snapshot** and confirm to remove a file. Switching capture off does not delete earlier files.
- Images, names and face descriptors are excluded from the paired alert protocol. The gallery relies on the device's normal account and unlock protection. Anyone with access to an unlocked app can review images. Lock your device and avoid showing private material on a projector.

## Deferred milestones

This release was built without runtime retesting at the user's request. The following are pending evidence, not observed passes.

1. Compare actual Door and Window bursts, stationary people, short passers-by, families, separated visits, crowded corridors, lighting and blocked views under each profile. Compare foreground, tray, Android preview and background service thresholds.
2. With an authorized non-sensitive scene, confirm both capture settings, correct event labels, readable image orientation, retention at 20, deletion, camera interruption, full storage, profile isolation and no images on the paired link.
3. Check the loud and silent choices separately with informed participants. Check local stop, blocked notifications and loss of network. Pair only when the user is ready. Check both directions and the 60-second expiry. A device receipt cannot stand in for a human response.
4. Complete earlier hands-free family and replay checks. Measure false warnings, latency, heat and battery use. Overnight connectivity alone does not establish continuous camera protection.
