# Relay Home • Session 2 operator guide

For the current build start with [Session 3 onboarding](../../deliverables/session-3/START-HERE.md). This older guide describes the saved Preview build and the managed private HTTPS option. With Session 3, the hub can infer a matching private interface from the configured hostname if RELAY_HOME_BIND is omitted. Use --session3 for the current package.

**Smart Home Security and Emergency Alert System**

## Start on the Windows laptop

1. Open the current Windows x64 preview `.relay-cache\one-click\Relay Home Preview.exe`. The previous candidate is `.relay-cache\one-click\Relay Home Session 2.exe`. The public 1.14 build predates these features. Keep the original release and its data. If another version is already running, disarm first and choose **Exit Relay Home** in its tray menu.
2. Open the candidate. The first run extracts the bundled runtime. Chrome or Edge must be installed. No development account is required. The optional network-camera path uses a separate FFmpeg installation on PATH.
3. On the laptop select **Home app & browser access**. Open the home app in another tab. On the first screen select **Show browser code**. Enter that code in the home app within five minutes. One code connects one browser. Use a private trusted device.
4. In the local console, use **Set up camera**. For an authorized private RTSP source choose **Network camera or recorder**. Follow the [camera setup guide](hub-camera.md). Keep the setup preview open until armed. The browser app can mark the line and zone and arm a prepared RTSP preview. No camera login goes to the phone.
5. The owner app displays RTSP frames and event metadata. Webcam, tile and Android sensors share their watch status and events. Set up those sources on their owning device. Only a Windows background watch can be disarmed from the homeowner browser, using its PIN. Keep the hub awake. Closing a foreground camera window stops that source. Closing the owner app leaves the headless RTSP watch running.
6. Use **Activity** to read the trigger, track, time, evidence availability and delivery information. **Acknowledge** marks an incident reviewed. **Disarm** ends monitoring. Encrypted evidence remains on the source device. To clear a browser grant use **Hub → Disconnect this browser**. The Windows console can revoke every browser at once.

## Phone access when ready

Native Android and browser access have separate pairing credentials. Windows does not expose a mobile web listener by default. Do not use the temporary test certificates for real access.

For mobile web access, supply these environment variables to the Windows launcher before starting it. Use a private network with a trusted certificate and a name resolving to the laptop. The settings are optional. There is no automatic DNS, firewall, certificate trust or router configuration.

| Variable | Meaning |
| --- | --- |
| RELAY_HOME_BIND | Laptop private IPv4 address on the authorized network |
| RELAY_HOME_HOST | Hostname or IP covered by the browser-trusted certificate, without a scheme or port |
| RELAY_HOME_CERT | Absolute path to PEM certificate chain |
| RELAY_HOME_KEY | Absolute path to the matching private key outside the repository |

Restart the hub after changing the environment. On the trusted network open the exact HTTPS address shown under **Home app & browser access**. It uses port 4319 and path `/home/`. If the address is absent, check all four settings and port availability. Do not continue through certificate warnings. The listener exposes only the homeowner app. Admin functions remain on loopback. Revoke the browser from Windows if a device is lost.

Install from the browser menu when offered or use Share and Add to Home Screen on iPhone. Connect from the installed app if the browser and installed app have separate sessions. Browser grants expire after 30 days. The browser app refreshes while open. Use the native Android receiver for background notifications. Neither physical platform was paired in this session. See [MDN installable PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) and [cookie scope](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).

## Faults, alerts and privacy

- A confirmed inward crossing creates a high-severity incident. Outside presence alone stays quiet under directional monitoring. Visibility loss within 30 seconds links to an earlier same-source crossing. A camera outage alone is a fault. Restored video needs two fresh pulses at least 500 ms apart. Matching a family profile cannot disarm the system.
- Local operation does not depend on internet service. Optional ntfy delivery records queue, retries and provider acceptance. The queue retries transient failures after 1.5 s and 5 s. Pending attempts expire and are not restored on reboot. A device receipt is separate from the human acknowledgement. Replay and lab events never send real notifications.
- **Silent SOS** keeps the laptop quiet. **Loud SOS** also requests a 20-second hub sound. The paired Android receiver may sound in either case. No automatic emergency call is made. Use the lab for isolated drills. Do not use actual SOS controls for practice on a linked device.
- If connectivity fails, live actions are disabled. An offline reload displays the cached public shell and lab. Private events and video are excluded from Cache Storage. Monitoring requires an active hub. Automatic startup is a tray launch, with no automatic reopening of cameras after a reboot.
- **Hub** shows the laptop's Windows AC state. The launcher samples every 1.5 seconds, requiring a stable change for 3 seconds. Battery or unknown status does not establish a building outage or tampering.

## Five-minute isolated demonstration

1. Show the connected app and the Windows power state. Keep the unpaired or test-only setup. For camera demonstrations use the separately verified fixture command below or a specifically authorized test channel.
2. Show the line and arrow. Explain that the tracker follows bottom-center body locations, with a deadband and time checks. Demonstrate the quiet pass-by and the one explained inward crossing using the replay test.
3. Show camera loss as its own fault, then the recovery record. In Activity compare provider, device and human status. Do not describe a simulated receipt as a phone notification.
4. Choose **Lab**. It starts with 230 V RMS, 5 A RMS, 50 Hz and 60° lag. The whole-cycle sine experiment at 6,400 samples/s gives 1,150 VA, 575 W and PF 0.50. Voltage and current use separate display scales. The lab computes RMS as the square root of mean squared samples and active power as the mean of instantaneous products. PF is undefined when apparent power is zero.
5. **Run entry & overload drill** combines a labelled synthetic person track with a virtual overload. The simulator takes 128 samples per cycle over four cycles. Applied test levels persist for the selected time step. Voltage below 190 V or above 255 V for 500 ms, or current above 10 A for 300 ms, latches the virtual breaker. Restore normal load then reset manually. These are demonstration thresholds only. The simulator controls no mains equipment.

## Verification and rollback

From the project root with Node 22, locked dependencies, Chrome, Edge, MongoDB on loopback, FFmpeg and OpenSSL available, run these commands in PowerShell.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:home
.\scripts\rtsp-fixture.ps1
npm.cmd run test:rtsp -- --browser
npm.cmd run test:gate
npm.cmd run test:tray
npm.cmd run test:watch
.\scripts\build-android.ps1
npm.cmd run build:windows -- --preview
npm.cmd run test:windows -- --preview
```

The isolated browser fixtures do not access the household camera. The RTSP source is a public-domain still. Movement decisions come from explicitly labelled synthetic tracks. See [test results](../../TEST_RESULTS.md) for measured outcomes.

To return to the previous build, disarm, revoke browser grants, exit the tray application and start the saved Session 2 or Session 1 candidate or original 1.14 executable. Do not remove the local data directory. The optional Session 2 web listener does not run in older builds. Keep a backup before switching versions. No release was published.
