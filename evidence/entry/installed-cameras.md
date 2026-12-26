# Use existing home cameras with Relay Home 1.14

For tiled recorder output and the optional internet warning service see [Recorder grids and internet alerts](recorder-alerts.md).

## Pick the input you already have

Open **Set up camera**. Leave the camera off until everyone who may be recorded has consented. Follow the row that matches your equipment.

| Available equipment | Where to start | What to expect |
| --- | --- | --- |
| Windows lists your camera, video bridge or capture adapter as a video input | **Use an installed camera or recorder → List connected cameras** | Choose the input, preview the actual channel and mark the area. Listing inputs may briefly activate the default camera after permission is granted. |
| DVR or NVR with a compatible video output | Connect the recorder output to a compatible video capture adapter. Select the adapter in Relay Home. | Use one live channel or a fixed uniform grid. Select the matching layout and one camera tile. Disable automatic page rotation and hide menus. |
| A camera vendor provides a Windows live viewer | Open one live channel or a fixed uniform grid in a dedicated window. In Relay Home choose **Use an installed camera or recorder → Choose CCTV window**. Pick the viewer window. | Windows foreground use only. The browser must report a window source. Tabs and entire monitors are rejected. Keep the feed visible and check the live timestamp. |
| Android recognizes the external camera or capture adapter | **Find a connected camera or recorder → Input → Preview lens** | Select a source exposed as an external [Android Camera2 input](https://developer.android.com/reference/android/hardware/camera2/CameraCharacteristics#LENS_FACING_EXTERNAL). Preview and background modes require compatible output formats. |
| Only a vendor phone app, cloud account or stream address is available | Check for a compatible video input or dedicated Windows viewer before relying on Relay Home. | There is no direct RTSP or ONVIF client, camera discovery, camera password field or vendor account integration. An arbitrary network camera does not automatically appear in either OS. |

No network scan is required. Keep passwords, stream URLs and pairing codes private. A brand, model and viewing app name are sufficient to discuss the next adapter. Do not enter camera addresses in the phone pairing form.

## Arm one input and optionally view a second

1. Confirm the preview is live and shows the correct scene. Select Door, Window, Valuable or Entrance. Set the region, profile and permissions. Keep the camera still.
2. On Windows, **Add a second live view** accepts another available video input or a separate viewer window. The second feed is view-only and closes when you leave. It does not produce alerts or snapshots. There is no paired-device video streaming.
3. To protect the main view, set the PIN and arm. Only compatible Windows camera inputs with a unique device name can transfer to the tray. The tray requests that same named input in its private browser session. Avoid duplicate names. On Android, disconnection of an external source does not authorize fallback to the front or rear lens. Disarm before switching.
4. A [shared application window](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackSettings/displaySurface) can include everything drawn inside it. Hide controls, avoid login screens and do not change channels during the watch. Stop sharing before using that window for anything else. A continuing stream of identical sampled pixels for 12 seconds triggers a stale-view warning. A static scene can cause false warnings. A changing overlay may hide a frozen camera feed. A vendor viewer may block window capture.

## Snapshots and SOS

**Off** is the initial setting. **Restricted incidents only** allows a still for a shifted or obstructed camera, suspected replay, or repeated activity that reaches the door or window attempt threshold. Poor lighting can resemble a blocked lens. Repeated visits and ordinary openings do not qualify. A permitted still may still show a bystander. Up to 20 encrypted stills remain on the device that analyzed the feed. Previously stored files are preserved until removed or rotated. [Full rules and deletion steps](live-protection.md).

Both **Sound alarm and send** and **Silent SOS** remain available. Silent applies to the sender. The receiver may sound. Without a working paired route there is no delivery to another device. A receipt is an app response. It cannot confirm a person has seen the alert.

## Optional alerts away from home

You can keep ordinary home Wi-Fi pairing. For the optional remote route, use an already configured private Tailscale network under your control. Do not expose the laptop or recorder through a public port or public camera link.

1. Connect Windows and Android to the same private network and restrict access to the intended devices. This release does not install or configure a VPN. The laptop must remain powered, awake and running Relay Home. Keep the Android notification service and VPN active.
2. When ready to pair, disarm any linked phone watch. On Windows open **Phone alerts → Pair Android**. For an existing receiver use **Change connection**. Expand **Get alerts away from home** and select **Pair through Tailscale**. The route changes immediately and a new pairing is required. One route and one receiver are supported at a time.
3. On Android open **Pair over Wi-Fi**. Enter the private laptop address shown in Relay Home. Match all six identity groups on both devices before entering the short-lived code. Stop if any group differs.
4. Windows requires one matching Tailscale adapter with a [Tailscale IPv4 address](https://tailscale.com/docs/concepts/tailscale-ip-addresses). Android requires a VPN with a matching address range and a route to that laptop. The app still checks the pinned certificate and paired token. The optional ntfy service works separately from this private route. If the tunnel stops, remote delivery can fail. Pair again through regular home Wi-Fi to return to local-only operation.

## Possible fall alerts

This optional experimental feature needs **Detect people**. Use a steady, side-on view with one person's full body and the floor visible. The heuristic looks for at least two upright observations followed within three seconds by a nearby, wider, lower body box that stays low for at least three seconds. A group, a missing person detection, an inconsistent position or a long gap resets tracking. The warning is independent of a possible family match.

Deliberately lying down or camera movement can look similar. A partial view, a person outside the frame or a detector that loses the person can hide a fall. The warning does not trigger an incident still, automatic emergency call or medical response. This is an unvalidated prompt to check on someone. Do not rely on it for medical monitoring or deliberately fall to demonstrate the feature.

## Examiner walkthrough

On Windows, choose **Activity → Walk through camera activity**. Review the retained watch events from oldest to newest with **Previous** and **Next**. The review freezes the list at opening. End and reopen to include newer events. On Android open **Recent camera activity** and tap an entry. The explanation covers the observed signal and whether current policy permits a still. Neither view claims a photo exists. This review does not show private images, profiles or pairing details. Keep any separate gallery and pairing screens closed before presenting.

No cameras, pairing, live alerts, fall detection, recordings, screen layouts or overnight behavior were retested for this development release. Hardware compatibility and delivery remain pending. Previous academic evidence applies to the versions originally covered.
