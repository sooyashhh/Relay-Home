# Relay Home 1.14 | Recorder grids and internet alerts

## Connect the DVR or NVR

Your monitor shows a group of camera tiles. Relay Home needs the same live picture as a video input. The monitor alone does not give the app access.

- **Recorder with a video output.** Use a compatible capture adapter that provides the recorder picture to Windows or is exposed to Android as an external Camera2 input. To keep an existing monitor connected, use a spare compatible output or a capture device with pass-through. Leave the existing recorder and recording schedule in place.
- **Existing Windows viewing software.** Display a live, fixed, edge-to-edge camera grid in its own window. Hide sidebars, menus, pop-ups and playback controls. In Relay Home choose **Set up camera → Use an installed camera or recorder → Choose CCTV window**. Select only that window and keep it visible. No camera account, password, stream address, port forwarding or network discovery is needed in Relay Home.
- **No compatible source.** A monitor picture, vendor account or phone-only viewing app by itself is insufficient. Direct RTSP, ONVIF and vendor recorder login are outside this build. Do not send credentials or camera addresses to anyone.

## Select a tile

1. On Windows, enable the capture input or viewer window and find **Recorder layout** above the preview. On Android open **Set up camera → Find a connected camera or recorder**, select the external input and choose **DVR or NVR layout** before **Preview lens**.
2. Pick **2 × 2**, **3 × 3** or **4 × 4**. Count across each row from the top left. The numbers refer to screen positions, which can differ from channel numbers printed by the recorder. For example, the bottom-left position on a 3 × 3 screen is tile 7.

| Top left | Top middle | Top right |
| --- | --- | --- |
| 1 | 2 | 3 |
| 4 | 5 | 6 |
| 7 | 8 | 9 |

3. Check that the enlarged image contains only your intended camera before enabling recognition or snapshots. Use **Single** for a full-screen individual channel. If the recorder uses a large central tile, borders, letterboxing or a rotating layout, switch to a uniform full grid or a single live channel first. A wrong layout can include adjacent cameras.
4. Select Door, Window, Valuable or Entrance. Mark the area in the enlarged view. Android background mode uses the middle 60% of the selected tile. Choose the protection mode, set the watch PIN and arm. Windows tray use requires a uniquely named camera input. A shared application window requires foreground use. On Android, keep a tiled preview open when starting the background watch.
5. Keep the camera arrangement and recorder page fixed. Disarm before switching layout, inputs or recorder pages. Windows preview and tray and Android background monitoring warn after 12 seconds of identical sampled tile pixels. A static scene can cause a false warning. A changing timestamp can conceal a frozen feed. Verify the source independently.

**One active tile per watch.** The selected tile supplies area detection, person and face analysis, replay checks, optional posture warnings and eligible local snapshots. Smaller tiles can lack enough detail for reliable recognition. The other tiles are not armed. A second Windows live view is view-only. Background transfer and tile alignment on specific hardware remain unverified.

## Enable internet warnings only if wanted

The local app does not need a cloud account. Internet alerts are off initially. They use the separate [ntfy Android app](https://docs.ntfy.sh/subscribe/phone/) as the receiver. Relay Home and ntfy do not need to be paired through home Wi-Fi for this route. Local phone pairing is still used for detailed private alerts and SOS.

1. On the receiving phone, install ntfy and allow notifications. Leave the subscription connected. Read the app's [instant delivery guidance](https://docs.ntfy.sh/subscribe/phone/) if the phone sleeps or restricts background apps.
2. On the device doing the monitoring, open **Internet alerts → Create random topic**. Do this privately, away from a projector. A random 32-character topic is generated locally. It is not a DVR login or a six-digit Relay Home PIN.
3. In the receiving ntfy app subscribe on **ntfy.sh** using the exact topic. Keep the sender's setup visible. The draft is hidden when the sender leaves the app and expires after ten minutes. Start over if the draft is lost. A different camera device needs a separate topic.
4. Only after subscribing, choose **I've subscribed · Enable** in Relay Home. No message is sent during setup. The sender saves its topic with Windows current-user protection or Android Keystore encryption. No topic is in this project or ZIP.
5. To stop new publications, choose **Turn off and forget topic** and confirm, then unsubscribe on the receiving device. A request already in flight may still arrive. Removing a topic does not remove old messages on other devices. If a topic is disclosed, discard it and create a fresh one.

## What leaves the device

The only notification text is **Please check the app.** The sender posts to the generated HTTPS topic after a new camera warning. It does not send event type, name, image, audio, camera identifier, address of the recorder, watch PIN or location. Routine arm/disarm, expected passages, family matches, SOS, academic simulations and historical events are excluded. An independently triggered camera warning can still occur during a family visit.

The [ntfy publishing guide](https://docs.ntfy.sh/publish/) explains that the topic functions as a secret. Anyone who learns it can subscribe or post. This is not an account-restricted inbox or end-to-end encrypted delivery. The provider can observe the topic, generic message, connection address and timing. Mobile push infrastructure may process the notification. Relay Home asks ntfy to skip server message caching via X-Cache set to no. This reduces retention and means offline messages can be missed. The receiving app may retain local history.

Each sender limits publication to one warning per 30 seconds. There is no delayed resend queue. **Accepted by ntfy** means the service returned success. It does not confirm phone delivery, identity or human acknowledgement. Check Relay Home locally for the actual incident details. Do not use a generic message to authorize entry or cancel a warning.

SOS retains the existing paired link and loud or locally silent choices. Internet camera warnings do not call emergency services. Keep an independent way to get help. Both development builds were prepared without runtime retests, camera access, real notifications or pairing at the user's request.
