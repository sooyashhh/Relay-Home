# Live Door and Window modes

These modes use camera frames on the device you arm. They work independently of the 3D simulator. The camera owner chooses the view and grants access. The laptop can run its own watch without a phone. The Android background watch can run without a laptop. Linking a phone makes it the camera for the laptop watch. The hub supports one active camera at a time.

## Aiming and arming

- **Windows** — Select **Set up camera**, **Laptop webcam** and **Enable camera**. Pick **Door** or **Window** and position the box over the closed opening. Include the path on either side. Turn on **Keep watching in the Windows tray** if you intend to close the window. Choose a PIN and arm.
- **Android** — In **Set up camera**, select a lens and an entry mode. Use **Preview lens** to aim. The guide is approximate because the preview may crop the image. The background detector measures the central 60% of each raw sensor dimension. Set a PIN and select **Start background watch**. Wait for the armed status. No laptop connection is needed.
- **Android foreground or USB** — The existing **Open simulation → Phone camera** tool can also run the live modes. Select the area in the preview. The camera stops if you leave the foreground tool. For screen-off use, choose **Set up camera** on Security home.
- **Remote alerts** — Use version 1.8 on both devices. Pair on trusted Wi-Fi when ready. The laptop can send its camera events to the paired phone. To use the phone as a linked sensor, select **Link Android camera** on Windows, then **Share with laptop** on the phone and enter the separate camera code. The paired phone does not receive a second Wi-Fi copy of its own linked warnings.

Aim only at an area you are permitted to monitor. Keep the camera steady and powered. Start with the opening closed and the scene empty. A noisy, very dark, backlit or featureless scene can make the reading unreliable. A watch must be rearmed after shutdown or restart.

## Reading the alerts

| Indication | Observation |
| --- | --- |
| Motion across doorway or window | Movement progressed from an outer third of the box through the centre to the opposite third on either axis. |
| Another crossing | After a quiet interval, a further movement crossed the area. One person returning can also cause this event. |
| Repeated movement | Two distinct bursts of local movement occurred within four seconds. |
| Sustained movement | Motion continued near the opening for at least 3.2 seconds. |
| Door or window view changed | At least 18% of the region remained different from its initial appearance for five seconds. |
| Local detail changed | A smaller portion stayed visibly altered with new or missing contrast edges for four seconds. |
| Camera view shifted or obstructed | A large fraction of the surrounding image changed for at least 1.8 seconds. |
| View obscured or too dark | Little contrast, excessive brightness or darkness persisted for 1.5 seconds. |
| Camera feed interrupted | A camera fault or missed feed heartbeat was detected. |

**Allow one visitor** requires an active Door watch and its PIN. Confirm the person yourself before using it. The next detected door crossing within 30 seconds is recorded as expected. An unused permission expires. A consumed permission cannot be reused in that watch. The system cannot identify who crossed. Anyone crossing first can consume the allowance. Closely spaced movement can merge into one crossing. Sustained change, repeated disturbance, other alert types and loss of the feed can still raise warnings.

Each type of evidence is reported once per armed entry watch. Review activity and disarm with the PIN before rearming. A warning is not proof of theft, damage, intent or a person count. The camera cannot establish lock position, authenticate a relative or confirm that glass broke. A movement can be missed if it is fast, faint, partly out of frame or does not traverse the bands. Pets, reflections, shadows, camera vibration and lighting changes can produce alerts. The 3D scenarios use separate virtual contacts and have no control over a live watch.

## Storage and validation status

Brightness samples stay in the local processing path. No camera frames or audio are recorded. Windows keeps event metadata in the local database. The Android background camera retains its last 20 local event records in private app preferences. The phone UI shows time, mode and event type. This list is separate from the optional linked watch and simulation history.

Version 1.8 is a development build. No functional retest, physical-camera trial, phone pairing or overnight session was performed for this update. These are implementation thresholds, with no measured detection accuracy or guaranteed delivery.
