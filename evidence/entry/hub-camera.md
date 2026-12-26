# Entrance watch • Windows hub candidate

This feature is on feature/relay-final. The public 1.14 EXE predates it. Keep the existing release and personal settings intact.

## Set up an authorized input

1. Start the Windows candidate. Keep the laptop awake, connected and on a trusted network. Open **Set up camera**.
2. For a network camera or recorder, select **Network camera or recorder**. The hub needs FFmpeg on its PATH. Enter a view-only private IPv4 RTSP address. A fixed address uses its own channel. If the device uses numeric channels, insert `{channel}` where the channel number goes in the manufacturer's address, then set Channel. Special characters in credentials may require URL encoding. Avoid sharing links, screenshots of settings or logs with credentials.
3. Choose **Test connection**. Wait for the channel to appear and the person check to finish. Verify an advancing camera clock or movement in a safe area. If unsupported, try a compatible capture input or the [dedicated viewer](installed-cameras.md). Cloud-only models and ONVIF profile selection have not been verified.
4. For a webcam or capture device choose **Entrance**, keep person detection on, then select **Require an inward crossing**. For a recorder grid select the layout and tile first. The dedicated viewer requires its window to remain visible. A compatible camera can use the Windows tray option.
5. Frame the whole body, including the ground on each side of the entrance. Drag both endpoints across the threshold. Switch to **Zone** and move the four corners over the protected floor. Keep the area convex. The white arrow must point inward. Use **Flip direction** to reverse the arrow. Tab to a handle and use arrow keys for fine adjustments.
6. Choose local sound, set a six-digit PIN and arm. The RTSP hub keeps running with web pages closed. Stopping the hub, rebooting or sleeping interrupts protection. Windows startup does not reopen a camera without consent. Use the same PIN to disarm. The network address is then forgotten.

## Acceptance evidence and remaining physical trial

| Device or fixture | Protocol and channel | Result |
| --- | --- | --- |
| MediaMTX 1.23.0 on loopback | RTSP TCP, H.264, single fixture path | Windows FFmpeg 9.1 decoded the public-domain still. YOLOX Nano detected one person. Static scene, stream stop and recovery checked. |
| Labelled positions | Synthetic person coordinates, isolated service | Pass-by quiet. Inward confirmation showed a linked replay incident. No external dispatch. |
| Owner DVR or NVR | Model, firmware, codec and stream unconfirmed | Pending owner-approved channel. |
| Native Android receiver | Authenticated TLS polling | Loopback tested. Physical receipt, sleep and extended monitoring pending. |
| Android and iPhone web clients | Responsive browser layouts | Desktop Chrome emulation only. Paired HTTPS access and PWA installation remain planned. |

For a physical trial record only date, authorized device model, firmware, channel number, codec and outcome. Have a consenting person walk past, then enter and exit. Expect one inward alert and no pass-by or exit alarm. Repeat after rearming. Interrupt only a dedicated test feed and check separate loss and recovery. Verify the event ID and timestamp on the hub and record phone receipt separately. Do not disconnect the household recorder or send an emergency notification.

## Reproduce locally

Use Node 22, the existing lockfile, Chrome, MongoDB on loopback port 27017 and FFmpeg. From PowerShell in the project root run the following.

```powershell
npm.cmd run build
.\scripts\rtsp-fixture.ps1
npm.cmd run test:rtsp -- --browser
npm.cmd run test:gate
npm.cmd run build:windows -- --candidate
npm.cmd run test:windows -- --candidate
```

The fixture uses loopback port 18558. Keep the temporary MediaMTX license beside its executable. See [notices](../../THIRD_PARTY_NOTICES.md) and [check results](../../TEST_RESULTS.md).
