# Relay Home

**Development branch · Smart Home Security and Emergency Alert System**
The mobile-first PWA shares one headless Windows AI hub with desktop browsers. This branch contains the source, project memory and reviewed measurements. Local ZIPs, camera data and experimental weights are excluded. The published 1.14 release is unchanged.

Start with the [latest handoff](HANDOFF.md), [architecture](ARCHITECTURE.md) and [remaining milestones](MASTER_PLAN.md). The [tracking comparison](evidence/entry/crowd-study.md) and [independent detector check](evidence/entry/detector-study.md) document missed people and false alerts. For virtual cameras, see the [one-click CCTV suite](evidence/entry/cctv-suite.md). The [30-minute replay](evidence/entry/cctv-endurance.md) verified two independent test hubs. Physical recorder and phone checks are pending.

## Final academic audit and demonstration

Use the separately extracted **RelayHome-Academic-RC3.zip** on the prepared laptop. Start **Open-Exam-Lab.cmd** and confirm **Offline lab**. The connected hub runs separately. Read the [examiner audit](FINAL_AUDIT.md), [three-speaker script](deliverables/academic-29/TEAM.md) and [worked questions](deliverables/academic-29/VIVA.md). The ten-minute route requires no home video, account or phone. The ZIP, slides and private recordings stay off this branch.

## Academic RC1 rollback

Extract the full local **RelayHome-Academic-RC1.zip**. Double-click **Open-Exam-Lab.cmd** for the offline examiner experience or **Relay Home.exe** for the separate Windows hub. See [installation and troubleshooting](deliverables/academic-29/INSTALL.md), [ten-minute demonstration](deliverables/report/examiner-10-min.md), [30 viva answers](deliverables/academic-29/VIVA.md) and [academic materials](deliverables/academic-29/README.md). The [RC verification record](evidence/entry/academic-rc.md) includes the expected ZIP checksum. The [concurrent GPU replay](evidence/entry/concurrent-rc.md) covers a specific test workload. The [prior interruptions](evidence/entry/preview-interruptions.md) remain relevant.

## Previous local builds

**Earlier local Crowd build** · Extract RelayHome-Phone-Tracking-Crowd.zip and double-click **Relay Home Phone.exe**. Pair an iPhone or Android browser over trusted home Wi-Fi, then choose **Use this phone as a camera**. Keep the camera page visible and unlocked. Windows handles detection. See the [setup and safe test guide](deliverables/phone/START-HERE.md). Physical device acceptance is pending.

**Earlier Windows WiFi edition** · Extract the local RelayHome-WiFi.zip and open **Relay Home WiFi.exe**. The [current homeowner guide](deliverables/wifi/START-HERE.md) covers the one-time phone certificate, home Wi-Fi QR approval, device removal and included CCTV decoder. The native receiver is optional. Physical phone and recorder tests are pending.

**Earlier Session 3 local build** · On the development laptop, open `.relay-cache\one-click\Relay Home Session 3.exe`. Follow the [homeowner guide](deliverables/session-3/START-HERE.md) for QR approval and CCTV setup. See [examiner walkthrough](evidence/entry/examiner.md), [controlled comparisons](evidence/entry/session-3-results.md) and [draft academic files](deliverables/session-3/). The published 1.14 release below is separate.

## Earlier one-click Windows app (1.14)

Extract the whole ZIP and double-click **Start-Demo.cmd**. It launches **deliverables/Relay Home 1.14.exe** on Windows x64 with Chrome or Edge. Allow the first launch to prepare its local files. If an older copy is active, disarm any watch and choose **Exit Relay Home** from its tray menu before opening 1.14. The older desktop shortcut may still open 1.6.

## DVR or NVR with a tiled monitor

Use the recorder output through a compatible capture adapter, or select its Windows viewer window. Select the matching 2 × 2, 3 × 3 or 4 × 4 grid and one tile, counted from the top left. Check its enlarged preview before arming. Only that tile is analyzed in grid mode. Keep the recorder layout fixed. A monitor by itself does not provide a video input.

**Internet alerts** are optional and off by default. Subscribe in the ntfy companion app on the receiving phone. The sending device posts only “Please check the app.” for new camera warnings. The topic acts as a password. An internet alert carries no incident details and never triggers emergency dispatch. Read the [recorder and notification guide](evidence/entry/recorder-alerts.md) for the steps, privacy implications and limits.

## Existing camera systems

Open **Set up camera → Use an installed camera or recorder** on Windows. Choose a connected input, or share a dedicated camera viewer window for foreground use. On Android choose **Find a connected camera or recorder** for compatible external inputs. The optional Windows second view is for viewing only. There is no direct camera login or general RTSP or ONVIF client.

See [Installed camera setup and limitations](evidence/entry/installed-cameras.md) for the optional Tailscale alert route, possible fall alerts and the real event walkthrough. These are development builds. Hardware behavior, pairing and delivery remain unverified.

## Live protection in 1.14

On the Windows or Android home screen, open **Set up camera**, choose what to watch and select **Home**, **Away** or **Night**. The profile changes person and repeated-activity thresholds. **Away** is the default. Enable **Detect people** for lingering and repeat visits. Door and Window watches also check for repeated bursts in the marked region. All four additions are on live camera or emergency paths, separate from Open simulation.

**Emergency SOS** works with the camera off. Choose local sound and a paired alert, or send quietly from this device. The receiving device can still make noise. Pairing is required for delivery over home Wi-Fi or a configured private Tailscale connection. A receipt means the other app or notification service responded. It does not confirm a human response. The app does not call emergency services.

**Encrypted snapshots** are off by default. With permission, choose **Restricted incidents only** for suspected camera obstruction or movement, replay and repeated entry attempts. Other events cannot trigger a still. The last 20 snapshots stay on the camera device. Use **Snapshots** there to open or delete them. No photo is sent to the other device. See the [1.14 settings, SOS and incident guide](evidence/entry/live-protection.md) for exact behavior, limitations and deferred verification.

## Automatic family recognition in 1.14

Open **Set up camera** and enable **Detect people → Match family faces** with permission. When a local profile already exists, there are no movement prompts during everyday recognition. Windows can continue in the tray. Android can continue in the background after you start the watch. Each device uses its own encrypted profiles. The Windows camera model worker requires the packaged app.

To save a new profile, open the preview, choose **Add family member**, enter a nickname and follow three short turn or tilt prompts. Stay centered after the final prompt and choose **Save with permission**. Remove profiles from the same controls when disarmed. Existing profiles are preserved. Pairing is optional.

The camera checks for photo or screen replay and compares four recent observations. A strong consistent candidate can appear as **Possible family match**. No one has to turn their head to be recognized during a watch. A possible match is recorded quietly. Use **Activity → Family** on Windows or **Recent camera activity → Family** on Android. Nicknames remain outside history and alerts. Weak evidence, no clear face, multiple people, replay suspicion and analysis failure can still trigger warnings. All door, window, motion, item, tamper and feed checks remain independent. A match never authorizes entry or clears an alarm.

**Development build** — There has been no runtime retest or pairing. Ordinary cameras can be fooled by a photograph, replay, lookalike or synthetic video. Passive checks cannot offer the same challenge against a prepared recording as fresh random instructions. Read the [current camera guide and outstanding checks](evidence/entry/automatic-family.md) before using either camera.

## Live camera protection in 1.14

No pairing is required to use either camera independently. On Windows select **Set up camera → Laptop webcam → Enable camera**. On Android install [RelayHome-1.14.apk](deliverables/android/RelayHome-1.14.apk) and select **Set up camera**. Aim at a closed door or window and select **Door** or **Window**. Use a steady camera and a clear view of the crossing path. The existing **Valuable** and **Entrance** choices remain available.

For an expected visitor, verify the visitor yourself, enter the watch PIN on the camera device and choose **Allow one visitor**. Door mode can mark the next detected crossing within 30 seconds as expected. The permission cannot clear an alarm, silence a different kind of event or operate a physical lock. Repeated visual disturbances, crossings, longer changes, a camera shift and lost visibility can produce separate warnings. Multiple people moving together may produce just one crossing.

For background monitoring choose **Keep watching in the Windows tray** or **Start background watch** on Android. Pairing is optional for sharing alerts. The phone records recent background camera events on the device. Regional monitoring uses local brightness samples. Person detection and optional matching use separate colour samples. No frames or audio are sent to the other device. See [live modes and limits](evidence/entry/live-camera.md). The 1.14 packages were built without a runtime retest. The thresholds have not been validated on the user's hardware.

## Entry scenarios in 1.7

Select **Open simulation** and start with **Visitor at the door**. At the bell the examiner decides whether the resident has confirmed the visitor. Compare that run with **One approval, two people**, **Forced front door**, **Window entry** or **Broken glass**. No item needs to disappear for the perimeter rules to raise a warning. A delivery knock, someone leaving after damage and a failed window sensor produce different evidence. Choose **Other drills** for the original academic trials.

**Pause drill** lets you step through a case. **Choose next event** switches to manual control. Select the door or window in 3D for a close view, finish the drill and scrub the timeline. A new branch before the first warning preserves the original recording.

The new door, visitor, glass, occupancy and latch readings are simulated. Confirmation is a human decision. Live monitoring detects movement and changes inside the selected camera area. Those 1.7 drills use manual visitor confirmation and no physical lock integration. Version 1.7 was built without a runtime retest. The published academic measurements and earlier pass records refer to their original builds.

[Scenario menu](evidence/entry/drills-light.png) · [Door view](evidence/entry/door-dark.png) · [Window view](evidence/entry/window-light.png) · [Simulation details](evidence/entry/guide.md)

## Security home in 1.14

- **Set up camera** opens the local preview controls. Choose a laptop or linked Android camera. The camera stays off until you enable it.
- **Phone alerts** connects the [Android 1.14 app](deliverables/android/RelayHome-1.14.apk) on your trusted home Wi-Fi. Use **Pair over Wi-Fi** on the phone and compare all six identity groups. Select **Phone connected** and **Send test alert** on the laptop with the phone locked. A confirmation means Android reported the labeled notification in its active list.
- **Overnight check** measures eight hours of authenticated phone check-ins. It records the longest gap and flags interruptions over 15 seconds. Windows receives a temporary request to stay awake. Keep both devices powered and the laptop open. Reopen the shortcut if the dashboard session has expired. See the [test results and limitations](evidence/security/checks.md).
- **Open simulation** opens the resident dashboard and the private examiner controls. Project only the resident dashboard. Use **Security home** to return.

## Investigate a saved incident in 1.5

Finish a trial and return to routine. On the resident dashboard choose **Run history** and **3D replay** beside the trial. Press play, change speed or step forward until the parcel disappears. Pause and choose a timestamp in the event list to see what the system knew then. Compare the entry assessment with the later warning. **Back to plan** keeps your place. **Return to live** leaves the recording.

Playback uses saved simulation readings. It stays silent and sends no commands or delivery receipts. A new live incident interrupts playback. **Resume saved replay** returns to your previous observation. You can also open synced runs when the history service is configured. A completed recording opened on this device can be replayed offline in the same browser profile and at the same address while its cache remains available. See [checks and captures](evidence/replay/checks.md).

## Incident studio in 1.4

Choose **Free play** in the examiner window. Click the door, choose **Walk in**, take the parcel and press **+1 s** twice. Compare the entry-time model with the separate evidence of a missing item. Close the door and return the parcel. Finish the run, click **First sign** and start a new run from that observation. Return the parcel early to change the outcome. Try another hour or change the kitchen and panel readings. See the [walkthrough and test evidence](evidence/studio/checks.md).

The examiner's guided drills and **All trials** remain available. Either web window can open **3D home** to inspect the current run. Residents have read-only inspection and replay. Choose **Explore in 3D** for orbit and zoom. The virtual apartment uses simulated readings. **Theft watch** is a separate, opt-in camera feature. On Android, choose **Open simulation** for the resident dashboard and USB tools.

## Continuous monitoring

See [startup steps](START-HERE.txt) and [verification, limits and field checks](evidence/continuous/checks.md). Use the latest [Android development build](deliverables/android/RelayHome-1.14.apk). The earlier APKs preserve older experiments.

| Goal | Enable | What to expect |
| --- | --- | --- |
| Monitor on the phone alone | **Set up camera**. Choose a lens, preview the centre, set a PIN and start. | The camera service keeps checking the central 60% of sensor width and height. Wait for calibration. Switching apps, removing the task and locking the screen leave the service active. |
| Keep the laptop watch running | In **Theft watch** enable the webcam and check **Keep watching in the Windows tray** before arming. | Relay Home hands off the default lens to a separate background browser. Wait until **Windows tray watch** appears. Both dashboards can close. Double-click the shortcut or tray icon to disarm. |
| Receive laptop alerts by Wi-Fi | On the same trusted network select **Pair Android over Wi-Fi** from the laptop tray. On Android open **Pair over Wi-Fi**. Compare all six identity groups before entering the code and approving. | This enables a persistent Android listener for camera events. A lost connection produces a warning. An enabled listener attempts to restart after boot. |
| Use Android as a wireless camera | Pair Wi-Fi first. On the laptop select **Theft watch → Link Android camera**. On the phone enable **Share with laptop**, enter that separate camera code and start the background watch. | The phone processes frames locally. Windows gets source, event and feed health. A PIN disarm on Windows ends a connected phone watch. Check both devices after an outage. |
| Start the laptop hub automatically | Right-click the tray icon and check **Start at Windows sign-in**. Click again to disable. | Per-user startup runs the installed EXE with `--auto`. The Windows hub starts in the tray. Cameras require deliberate arming after restart. |

**Boundaries.** The Wi-Fi option uses HTTPS on TCP 4318 on a private IPv4 interface. Approve only your trusted local network. The Windows pairing identity is compared on both screens before Android pins the full certificate digest. A five-minute code allows five attempts. Only one receiver is retained. The separate camera grant applies to a single watch. The receiver sees current state and matching alerts among the latest 30 watch events. It cannot see the examiner console. Disarm before switching phones. **Disable Wi-Fi and forget phone** in the tray revokes the receiver. **Forget laptop** on Android clears local pairing. Re-pair if the address changes. An existing Tailscale network is optional for off-site access. A separate opt-in ntfy route carries generic camera warnings. USB is still available for the full simulation dashboard.

**Operation.** Keep devices powered and grant notification access. Use only authorized cameras and scenes. Camera access is indicated by a foreground notification or Windows tray state. Neither app silently reopens a camera after reboot. Power loss, forced sleep, ending the tray process, Android force-stop, OS limits, Do Not Disturb, network isolation or battery restrictions can interrupt detection or delivery. The desktop requests that Windows avoid idle sleep during a watch. A closed lid or manual sleep can still suspend it. The app does not identify theft, secure locks, contact responders or guarantee uninterrupted coverage.

**Local data.** The Windows hub stores its private identity, receiver token digest and selected address in the current user's Relay Home data folder. Keep this folder private and exclude it from submissions. Android stores the pinned identity, receiver credential and notification history in app-private storage. Phone camera frames and the live PIN remain in memory. No microphone, video storage or cloud account is needed.

## Foreground Android and USB options

Use [RelayHome-1.14.apk](deliverables/android/RelayHome-1.14.apk) on a compatible ARM64 Android phone or x86_64 emulator. This is a development build with a bundled interface. The original 1.0 study APK remains separate. Choose one of the following workflows.

| Goal | Steps |
| --- | --- |
| Use the foreground camera | Tap **Open simulation** → **Phone camera**, choose the rear or front lens, press **Enable camera** and allow camera access. Leave **Link to laptop** off. Position the phone securely, tap the preview to place the box and use **Smaller** or **Larger**. Choose **Valuable** or **Entrance**, set a six-digit PIN and arm. |
| Get laptop alerts on Android | Connect by USB as below. Under **Open simulation** → **Pair resident device**, enter the endpoint and viewer code. Tap **Pair device** and **Enable alerts** and allow notifications. Arm a camera in the private laptop window. Live banners and Android notifications report the camera source separately from simulation readings. |
| Use the phone as the laptop's sensor | Connect by USB. On Windows open **Theft watch** → **Link Android camera**. On Android select **Open simulation** → **Phone camera**, choose the lens, enable the preview and switch on **Link to laptop**. Enter the endpoint and separate camera code. Set the PIN and arm on the phone. The preview stays on the phone. Windows receives status and event metadata. |

**Optional USB link.** Connect one unlocked phone using a data cable. Enable USB debugging and authorize only your trusted PC. Right-click the Windows Relay Home tray icon and select **Connect Android by USB**. Use the exact address shown, usually `http://127.0.0.1:4317`. Pairing codes are single-use and expire in five minutes. The camera code grants access to that watch only. Keep the cable attached. The PC needs Android SDK Platform-Tools only for this feature. The project deployment uses the local SDK. A different PC can use `ANDROID_HOME` or the default Android SDK under local app data. The launcher uses ADB reverse and releases its own mapping on normal exit. Turn off USB debugging when finished. There is no need to expose a server on Wi-Fi.

**During a foreground-only watch.** Leave the camera app visible. Locking the phone or switching apps stops its camera. The Android alert option applies to the current connected session. Android permissions, channel settings and Do Not Disturb affect notification delivery and sound. Camera mode requests notification access when you enable the lens. The optional alert tone is separate. There is no cloud push or guaranteed delivery to a sleeping or closed app. Sessions expire after four hours. Renew beforehand by disarming, restarting and pairing again.

**Finish.** Enter the PIN on the camera device and choose **Disarm watch**. Pressing **Stop** alone signals feed loss. If the phone link breaks, check both devices and disarm on each as needed. Standalone detection uses memory and local alerts. Linked events appear in the laptop's recent watch history. A changed area can have many causes. Check the scene before acting. See the [field checks](evidence/mobile/field.md).

## Foreground laptop theft watch

This optional camera monitor runs separately from the simulated apartment. It is off at launch. Use only a camera and area you have permission to monitor. Keep the private window off the projector.

1. In the private window select **Theft watch** and **Enable camera**. Allow the browser to use the camera. A physical camera is optional for the rest of the app.
2. Select **Valuable** for a fixed item or **Entrance** for movement. Keep the camera stationary. Click to position the box or move it with arrow keys. Adjust **Area size** until the item fills most of the box. Avoid glare and featureless or poorly lit surfaces.
3. With the scene steady, choose whether to play the local alarm, set a six-digit PIN and press **Arm watch**. Keep the window visible and laptop awake. The resident web window gets a distinct live camera banner. Its sound toggle is independent.
4. Test in a controlled setting. Move the selected object out of the area for several seconds and check the alert and event log. For entrance monitoring move across the watched area. The alarm stays active until disarmed. Enter the PIN and choose **Disarm watch**. This releases the camera. **Stop camera** while armed interrupts the feed and raises a fault.

The valuable rule compares luminance against the armed reference for at least 2.5 seconds (20% changed pixels). Entrance mode compares recent frames for at least 0.6 seconds (8% changed). Both require multiple samples. A very dark, bright or textureless view and a missing feed can raise separate warnings. Only event metadata goes to the local database. Images are transient unless encrypted incident snapshots are explicitly enabled on the camera device. In the Windows app, person analysis uses a separate local process. The app never requests microphone input. PIN verification is session-only. The latest 30 events are shown. No camera events are sent to the optional history sync service or the earlier Android APK.

**Limits** — a scene change cannot establish theft or identity. Similar colours, slow movement or a small subject can be missed. Camera movement, people or light changes can trigger alerts. Closing the app, sleep, loss of browser access or power stops reliable monitoring. Browser sessions expire after four hours. Closing or restarting the app bypasses the session PIN and requires explicit rearming. This prototype has no lock control, automatic calls or emergency dispatch.

**Verification and assets** — `npm.cmd --offline run test:watch` uses Chrome's generated video input in a disposable session. No physical camera is accessed. The supplied [day view](evidence/watch/angle-day.png) and [evening view](evidence/watch/angle-night-phone.png) use the same furnished scene. `scripts/scene/home.py` generated the locally bundled geometry and four lighting passes using Blender bpy 5.1.2. The common 9.3 × 7.2 m layout aligns with the live overlays. Rebuilding the Windows app uses the supplied assets and requires no Blender installation. The older report and paper cover only the original experiment.

Only the EXE is needed on a compatible Windows 11 x64 laptop with Chrome or Edge. The app includes Node.js, MongoDB, the trained model and the built dashboard. The first launch uses local storage under `%LOCALAPPDATA%\Relay Home`. The database and history are independent of the developer installation. The localhost server prefers port 4317 and chooses another free port if needed. For the optional Android emulator, right-click the Relay Home notification icon and select **Pair Android emulator**. Use the endpoint and temporary code shown there.

The EXE is an unsigned local build. Keep the previous source ZIP, APK and academic documents for development or submission. For a Windows rebuild on the prepared project machine, run `npm.cmd run build`, `node scripts/windows/build.mjs` and `node scripts/windows/verify.mjs`. The packager uses Node 22 x64, the locked dependencies, Python 3, Windows PowerShell, the .NET Framework C# compiler and a local MongoDB Community 8.2 installation. The first build retrieves the matching Node license. The isolated check needs both Chrome and Edge, and exercises a fresh and repeat launch from a temporary folder.

For the **Smart Home Security and Emergency Alert System** viva, start with [START-HERE.txt](START-HERE.txt) and the [examiner walkthrough](deliverables/report/security-viva.md). Let the examiner choose the next sensor reading and watch the resident dashboard respond.

Local, fictional household monitoring simulation for the Nashik EE project. The resident clients are read-only. The laptop evaluates a trained logistic model for entry timing and conventional rules for virtual emergencies. Sensors, contacts and family delivery states are synthetic. Connected client render acknowledgements are measured.

## Give the examiner control

1. Extract the full package. Install Chrome, Node.js 22 with npm and MongoDB Server 8.2. Start the local MongoDB service. The ZIP includes the web build. From source, install and build using the commands below first.
2. Double-click **Start-Demo.cmd** in the project folder. On first use, accept the dependency install while online. Keep the console open. The launcher starts the server on 127.0.0.1 port 4317 and pairs two temporary Chrome windows. It uses the local database `relay_hands_on` and retains run history. If a server already owns that port, use its paired examiner page and select **Hands-on demo**, or finish the earlier session first.
3. Keep both windows visible and project only the resident dashboard. Optional sound is controlled there. Hand the private window to the examiner. Pick a marker, press **Start demo** and wait for the decision. Choose **Watch recovery** when an alert pauses. After the run, choose **Try another choice** or **Return to routine**. **All trials** restores access to the original controls.
4. To add the Android emulator, type `viewer` in the launcher's console, press Enter and pair the APK at `http://10.0.2.2:4317`. Keep the app in the foreground. Type `quit` and press Enter to close the session.

After setup, `.\Start-Demo.cmd --check` exercises both roles headlessly against a disposable database. `npm.cmd --offline run test:hands` exercises all three interactive choices in Chrome. `npm.cmd --offline run test:hands:android` adds the installed demo APK on a dedicated, unpaired RelayHome35 emulator. These checks stay separate from the frozen study. For a terminal comparison with archived receipts use `npm.cmd --offline run demo:proof -- 44`.

## Run on Windows

Use Node 22.19.0, npm 10.9.3 and MongoDB Server 8.2. Start from the folder containing this README. Once dependencies and the web build are prepared, the local demo runs without external services.

```powershell
npm.cmd ci
npm.cmd run build
Get-Service MongoDB
npm.cmd start
```

If MongoDB is installed without a running service, run `.\scripts\start-mongo.ps1` in a separate terminal. It keeps a workspace-local database and binds to loopback. The server defaults to database `relay_home` at port 27017.

1. Open [the dashboard](http://127.0.0.1:4317) and [the examiner portal](http://127.0.0.1:4317/examiner) in separate browser windows. Check [server health](http://127.0.0.1:4317/health).
2. In the running server terminal type `viewer`, press Enter, and enter the displayed code on the dashboard. Type `examiner` for the second portal. Each code can be used once within five minutes. Issue a new viewer code for each resident device.
3. In the examiner portal choose Kitchen smoke, use seed 24 and press Start. Each second the server saves a kitchen sample in MongoDB, then publishes a snapshot. Two consecutive samples at or above 45 on the synthetic smoke index raise one incident. A reading below 25 closes it. Ordinary cooking is the matched benign comparison.
4. Inspect the dashboard’s room evidence, scrub the observation cursor, or use Run history after the drill. Turn on alert sound locally before a drill to hear it. The examiner can reveal a trial after it ends.

## Rehearsal

Use **Dark** or **Light** in the header to set the appearance on each device. The two apartment renders share the same geometry, room targets and camera. On the dashboard, press Escape or double-click the plan to leave room zoom. Select **Full home** on Android. Smoke and fire effects follow the recorded incident at the selected observation. The visual effects stop moving in replay, when paused or disconnected, and with reduced motion enabled.

Use a separate viewer code for each device. Keep both resident screens open. All drills begin with five background observations and run for 20 one-second observations unless the examiner ends them early. Reset after a completed run to resume the ordinary household schedule.

| Examiner choice | Comparison | What to look for |
| --- | --- | --- |
| Return at an unusual hour | Return at a familiar hour | With seed 24 the front door opens at observation 6. At observation 7 the same movement and occupancy change occur in both runs. The 02:00 hour appears on 0 of 28 prior days and the 18:00 hour on 19. The rare hour prompts a quiet review. |
| Kitchen smoke | Ordinary cooking | The second consecutive smoke index of at least 45 produces one warning. |
| Kitchen fire | Ordinary cooking | Both high smoke readings also have a temperature of at least 48 °C. The simulator groups the evidence into one urgent drill. |
| LPG rise | Stable gas background | Three consecutive synthetic LPG index readings of at least 45 produce one drill. |
| Possible unauthorized entry | Routine item movement | A door crossing increases occupancy. The virtual shelf item remains absent for three successive readings. A brief move does not raise an incident. |
| Virtual distress signal | Scheduled rest | Both residents can rest quietly. Only an explicit simulated distress indication raises this drill. |
| Possible fall | Ordinary sitting | A moving transition from upright to horizontal precedes three still readings. Sitting or missing motion data cannot establish this pattern. These are demonstration events with no clinical interpretation. |

The profile counts distinct days with an entry in each hour over 28 earlier synthetic days. The dashboard shows the clock rule, the entry model decision and its two largest signed contributions. When the model is unavailable, the historical frequency rule uses a 10% cutoff for a quiet review. The detector never treats rarity alone as proof of unauthorized entry. The synthetic kitchen background uses a smoke index of 8 plus up to 3 points of seeded variation, LPG index 6 plus up to 3, and temperature 26 °C plus up to 0.6 °C. Indices are rounded to integers. The demonstration thresholds and scripted trends have no physical calibration.

At detection, a single incident stores a fictional family inbox delivery to Mira and a simulated call to Dev. Recorded contact states describe the moment of detection. They cannot contact anyone. Step back one observation to hide the alert and both contacts. Moving forward shows the same ID silently. A below-25 reading clears the relevant kitchen index. The fire rule also requires a temperature below 35 °C. For entry, the shelf item must be present and the door closed.

## Electrical demonstration

Choose **Power flow** on either resident screen. Motion tracks relative simulated load. Lines stop moving when the run is paused, replayed or disconnected, and the moving marks disappear when supply is lost. Read supply state from the measured values and the schematic overlay. The apartment lighting stays visible in both themes for orientation during outages. The routes do not represent physical wiring.

The single-phase, 50 Hz simulation assumes ideal resistive loads and a power factor of 1. At 230 V RMS the living lamps draw 115 W, the kitchen hotplate 920 W and the bedroom lamps 115 W. Each branch uses its nominal resistance, so current is proportional to voltage. Branch currents add in phase, and the total active power is voltage multiplied by total RMS current. On the examiner screen choose **Show calculation** and select observation 1 to see 230 V × 5 A × 1 = 1,150 W. Missing voltage yields unknown current and power. Zero voltage yields zero current and power.

| Drill | Benign comparison | Simulation assumption |
| --- | --- | --- |
| Voltage fluctuation | Ordinary voltage | The background varies between 228 and 232 V after the first sample. Three consecutive energized readings outside 207–253 V raise a panel warning. |
| Sustained overload | Brief load increase | The hotplate adds 920 W stages up to an additional 2,760 W at nominal voltage. Three successive readings above both 10 A and 2,300 W on that branch raise a warning. |
| Short-circuit drill | Scheduled interruption | Both interrupt supply from observation 6 through 15. Only the drill has an explicit virtual panel fault indication. |

These preset comparisons illustrate steady-state arithmetic and software decisions only. They do not simulate fault currents, transients or protection hardware.

## Native Android

React Native 0.81.5, Gradle 8.14.3, Android SDK platform 36, build-tools 36.0.0, NDK 27.1.14297006, CMake 3.22.1. Use a JDK with javac available on PATH or set JAVA_HOME. The build script prefers a configured SDK and also recognizes the project-local SDK under .relay-cache. The debug APK includes the JS bundle and uses a developer-machine debug key. Keys stay outside the source tree.

Run `.\scripts\setup-android.ps1` to prepare the local SDK. The script checks the Windows command-line tools archive against its SHA-256 digest and requests missing packages. On first use review the Android SDK terms in the terminal. The build temporarily maps the project cache to an available drive letter from O through R because Windows Ninja limits header path lengths. Keep that drive letter available until Gradle exits.

For an emulator rehearsal use the project-local Android SDK and Android 35 default x86_64 system image. Run these from the project root with the regular demo server stopped. The test starts its own service on port 4317, pairs Android and Chrome, then closes the service to check the local cache.

```powershell
.\scripts\build-android.ps1
.\scripts\verify-apk.ps1
.\scripts\start-emulator.ps1 -Headless -Install
npm.cmd run test:device
```

If the emulator cannot route to 10.0.2.2, use the USB loopback rehearsal in the current PowerShell window. The check creates its own ADB reverse mapping, verifies the health endpoint and removes the mapping at exit.

```powershell
$env:RELAY_USB = '1'
npm.cmd run test:device
Remove-Item Env:RELAY_USB
```

The test uses the dedicated RelayHome35 emulator on port 5580. It runs at 720×1600 pixels with 320 dpi, equivalent to a 360×800 dp viewport. The tested Windows configuration uses WHPX, one virtual CPU and the host GPU. On a machine with little free memory, finish the build before booting Android.

For a live walkthrough, close the headless RelayHome35 emulator first. Once it has exited, start the visible emulator and launch the resident app. Start the demo server in the same terminal and use its viewer code.

```powershell
$adb = '.\.relay-cache\android-sdk\platform-tools\adb.exe'
& $adb -s emulator-5580 emu kill
.\scripts\start-emulator.ps1 -Install
& $adb -s emulator-5580 shell am start -n org.relayhome.demo/.MainActivity
npm.cmd start
```

For the emulator use `http://10.0.2.2:4317`. For an arm64 USB debugging phone, build with `.\scripts\build-android.ps1` to include both architectures. Use `adb devices` to identify the phone, then `adb -s SERIAL install -r apps/android/android/app/build/outputs/apk/debug/app-debug.apk` and `adb -s SERIAL reverse tcp:4317 tcp:4317` with its serial number. Enter `http://127.0.0.1:4317`. Other hosts require trusted HTTPS in the Android network policy. The native home uses a locally bundled top-down render of the web geometry with room targets and zoom. SQLite stores received runs on the device.

### Pair over trusted Wi-Fi

The laptop can serve the dashboard, examiner portal, HTTPS API and secure WebSocket on a single port. The default remains HTTP on laptop loopback for local browsers, the emulator and USB. For a separate phone or faculty browser use a private network, a laptop address reachable from the other device and a certificate that its OS already trusts. The DNS name or IP address used on the client must match the certificate. Keep the PEM key outside the project. The listener expects a PEM certificate chain and its matching unencrypted key.

In a new PowerShell window substitute the actual Wi-Fi adapter address and file paths. Start with the ordinary server stopped.

```powershell
Get-NetIPConfiguration
$env:RELAY_HOST = '192.168.1.24'
$env:RELAY_TLS_CERT = 'C:\RelayPrivate\fullchain.pem'
$env:RELAY_TLS_KEY = 'C:\RelayPrivate\server-key.pem'
npm.cmd start
```

Only use these settings on a trusted network. If Windows Firewall restricts access, ask the laptop administrator to allow inbound TCP 4317 for the Private profile on that subnet. Leave public networks and MongoDB closed. On each client, open `https://YOUR-CERTIFIED-HOST:4317/health` and check for `ready` without certificate warnings. Use the same HTTPS origin without `/health` in the Android laptop endpoint. The faculty browser adds `/examiner`. Pair each device independently from the laptop console. If the hostname does not resolve locally, the network isolates clients, or the certificate is untrusted, use the USB or emulator procedure above. Do not bypass trust checks. Closing the PowerShell window discards these session settings.

The automated transport test uses OpenSSL on PATH (tested with 3.2.4 from Git for Windows). It creates a short-lived test identity in memory and trusts it only inside the test client. It checks HTTPS and secure WebSockets on loopback. A physical phone rehearsal is separate.

## Local outage and sync rehearsal

The usual `npm.cmd start` needs only the laptop and MongoDB. Sync is opt-in. To try a second authenticated history process on this same laptop, stop any running demo first. Run the following once from the root. It creates a private local configuration with a random key and refuses to overwrite an existing file. Keep the file out of archives and source control.

```powershell
node -e "const fs=require('node:fs'); const key=require('node:crypto').randomBytes(32).toString('base64url'); fs.writeFileSync('.env',fs.readFileSync('.env.example','utf8').replace('RELAY_SYNC_URL=', 'RELAY_SYNC_URL=http://127.0.0.1:4318').replace('RELAY_SYNC_KEY=', 'RELAY_SYNC_KEY='+key),{flag:'wx'})"
```

In one terminal run `node --env-file=.env --import tsx apps/server/src/remote.ts`. In another run `node --env-file=.env --import tsx apps/server/src/main.ts`. With environment variables already set in PowerShell the equivalent commands are `npm.cmd run start:remote` and `npm.cmd start`. Use the same browser pairing flow as above.

1. Complete a familiar return. In **Run history**, the first list shows local recordings. **Synced history** shows up to 60 completed recordings read from the second process. Selecting one opens silent replay.
2. Stop only the history terminal with Ctrl+C. Start a kitchen smoke trial in the examiner portal. Check the incident ID on both clients. End the drill. Run history should show one queued run once any earlier uploads have finished.
3. Restart the history process. The panel refreshes automatically. Wait for the queue to drain and open the same run. Restart again and confirm there is still one copy.

The laptop writes an outbox entry in the same MongoDB document as each newly completed run when sync is configured. It sends only the public snapshot. Private trial names, seeds, pairing tokens and the answer key stay local. Retries use increasing intervals capped at 30 seconds. A pending upload stays tied to its original service address across restarts. Changing addresses does not transfer prior history. For the same run ID the receiver accepts identical content and rejects conflicting content. The sender checks the returned SHA-256 digest before clearing the entry.

This is a local test receiver. For a separately authorized remote installation, keep the receiver bound to loopback behind a trusted HTTPS reverse proxy, configure a matching server-only key and set the laptop's `RELAY_SYNC_URL` to the HTTPS origin. Use a separate history database. The receiver never issues commands. Keep the default laptop binding for emulator and USB rehearsals.

### Automated offline check

Use the dedicated project AOSP emulator only. Prepare the production web build, install the APK and leave port 4317 free. Ensure `RELAY_USB` is unset. Run `npm.cmd run test:offline`. The test uses a separate local history process and disposable databases. It checks both entry trials before stopping the history process, keeps the emulator subnet reachable while blocking off-subnet guest routes, and limits Chrome to loopback. It then blocks the emulator route to the laptop to check stale status, cached history and catch-up. It compares one sound record and two fictional contacts, restores the guest routes and verifies the queued upload, two service restarts, synced replay and a cold SQLite replay. See `evidence/offline`.

The AOSP guest uses temporary routing rules at priorities 8260–8262. The script removes its own rules on exit. After an abrupt interruption cold boot RelayHome35 with the existing no-snapshot launcher. No Windows network changes are needed. This verifies a virtual LAN and a local history outage. A physical Wi-Fi rehearsal still requires a paired phone, a trusted HTTPS endpoint, and a separate WAN disconnect with that LAN retained.

### Android movement and replay checks

With RelayHome35 running at 360×800 dp, run `npm.cmd run test:poses` to compare the same seated trial with and without motion. The script temporarily changes the dedicated emulator's transition animation scale, restores it and checks a horizontal posture against the web dashboard. See `evidence/poses`. Animation follows consecutive observed positions. Seeking, pausing or reconnecting shows the recorded location immediately.

Run `npm.cmd run test:offline -- --appearance` before `npm.cmd run test:device -- --replay-latest --profile`. The profiler expects the newest SQLite recording to be a completed smoke trial. It restarts the Android app with the laptop service stopped, opens the last cached run, steps across the alert boundary and returns to the first relevant reading. It saves separate `dumpsys gfxinfo` summaries under `evidence/profile` for startup, opening the saved trial and moving the cursor. Compare only like-for-like device settings. Emulation speed, screen resizing and other processes can all affect these measurements.

For a controlled comparison, keep the emulator running and stop other builds. Use `.\scripts\compare-replay.ps1 -Name trial1 -Candidate .\new.apk -Reference .\previous.apk` with two locally built APKs signed with the same key. The script preserves app data, profiles the candidate then the reference, and reinstalls the candidate. Use a new name per comparison. The two `evidence/profile-trial1-*` folders include APK hashes, the shared run ID and free host memory just before each test. Compare all three phases and report changes in host load.

### First launch on a clean emulator

Stop the project emulator before this check. Leave other emulators alone. Use a unique profile name so the existing SQLite history stays intact. The following commands install the packaged demo from `deliverables/android` and verify the installed binary and pairing screen. The backend and Metro can both stay stopped.

```powershell
.\scripts\start-emulator.ps1 -Headless -FreshName first-launch
npm.cmd run test:fresh
.\.relay-cache\android-sdk\platform-tools\adb.exe -s emulator-5580 emu kill
```

The new AVD stays under `.relay-cache/android-user/avd-first-launch`. The normal launcher uses the original AVD. See `evidence/fresh` for first-launch evidence. To test a newly built candidate set `$env:RELAY_APK = 'apps/android/android/app/build/outputs/apk/debug/app-debug.apk'` before the check, then remove that variable afterwards.

## Verification

The [entry experiment](ml/README.md) includes training and evaluation instructions. The resident **Engineering** view shows the observation path and lets you open the trials behind each non-empty confusion count. The **Event timeline** is tied to the observation cursor. Select a past event to inspect only the evidence available then.

On localhost or trusted HTTPS, the paired resident tab can reload its most recently saved run during a service outage after its service worker is ready. IndexedDB holds the recorded data. The static cache excludes API responses, the examiner portal and socket traffic. A fresh session still requires pairing. On Android, cached runs remain accessible after a cold start. No live data is exchanged while the service is unreachable.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:browser -- --appearance
npm.cmd run test:hazards
npm.cmd run test:motion
npm.cmd run android:bundle
```

The complete device check exports real-time delivery records to `evidence/delivery.csv` and `evidence/delivery.json`. Run `npm.cmd run report:tables` after a completed 11-run check. It validates the paired incident IDs and simulation clock, then writes [preliminary tables](deliverables/report/preliminary-results.md). Round trips run from server dispatch through the client’s foreground render callback to the server’s receipt. They include network delay. The end-to-end check runs on an emulator and does not measure a physical screen or an emergency response.

The integration and browser checks require local MongoDB. The browser check also requires Chrome. It pairs separate resident and examiner contexts, saves desktop screenshots in evidence, and regenerates both native scene images. Run it before building Android if the Three.js geometry or lighting has changed. Both checks create disposable uniquely named test databases. The motion check records browser frame callbacks during a real-time entry. These intervals do not measure phone display performance. For the dual-size emulator rehearsal run `npm.cmd run test:offline -- --appearance` on RelayHome35. It temporarily changes the guest viewport from 360×800 to 412×915 dp at 320 dpi and restores the original dimensions after each capture.

### Freezing the measurement inputs

Keep the last working checkpoint before a new measurement campaign. Run the appearance checks, first launch, offline rehearsal and the 11-pair device check using the same build. The device check publishes timing data only after all 11 pairs and the final silent replay have passed. Verify the packaged file with `.\scripts\verify-apk.ps1 -Apk deliverables/android/RelayHome-1.0-demo.apk`.

`npm.cmd run report:freeze` regenerates the preliminary tables, checks Python and Node parity and recomputes the classification metrics. It requires matching APK hashes for delivery, offline and fresh-device evidence. It checks both desktop and phone resolutions for four interface states in each theme. It writes `deliverables/report/results-v1.json` once. A repeated check compares the existing file byte for byte and fails if inputs changed. Preserve a complete checkpoint with that file before collecting any further evidence.

## Source

- packages/core/src/index.ts defines shared room coordinates, sample units and the two-sample smoke rule.
- packages/core/src/electrical.ts contains the branch calculations, power-flow geometry and electrical rules. apps/server/src/power.ts generates synthetic measurement inputs.
- apps/server/src/simulation.ts generates seeded readings. Private trial data stays on the server.
- apps/server/src/routine.ts generates ordinary household schedules and past-only entry profiles. apps/server/src/hazards.ts evaluates observation prefixes and records incidents. The accelerated browser check in scripts/hazard-check.ts tests behaviour only and supplies no real-time performance measurements.
- apps/server/src/service.ts validates roles and commands, advances the run, saves state and broadcasts public observations. MongoDB run documents and the audit trail are managed by store.ts.
- apps/web/src contains the resident dashboard, original Three.js apartment and examiner controls. apps/android/App.tsx consumes the same snapshots and uses the native SQLite and tone module in the Android source tree.
- The default server binds to loopback. RELAY_PORT, RELAY_HOST and RELAY_MONGO_URI override local defaults. Keep the pairing terminal private.

## Demonstration package

Use a fresh, short writable path such as `C:\RelayHome` on Windows 11. Extract the whole ZIP first. Keep the original ZIP as a backup. The APK, prebuilt web client, model, replay fixture and academic files are included. The Android SDK, JDK, MongoDB, Node.js and npm dependencies are separate. For the laptop, install Node and MongoDB as specified above. Use Chrome for the demonstration. From the extracted root, run `npm.cmd ci --no-audit --no-fund` once with internet access. The ZIP includes the web build, so you can skip rebuilding for a rehearsal. Keep node_modules in place for later offline launches.

Launch with `npm.cmd start` in a fresh terminal. Defaults match [.env.example](.env.example). The command uses process variables and does not load that file. For a private .env configuration use `node --env-file=.env --import tsx apps/server/src/main.ts`. Never include a populated .env in a handoff. The lockfile pins dependencies including React 19.1.0, Three.js 0.181.2, Vite 7.2.4, Express 5.1.0, Mongoose 8.20.1, Socket.IO 4.8.1, TypeScript 5.9.3 and Playwright 1.56.1.

For the packaged APK on an emulator, prepare the project SDK once with the JDK on PATH (tested with JDK 21.0.9). Use the following from a second PowerShell window. Leave the emulator visible for presenting.

```powershell
.\scripts\setup-android.ps1
$apk = 'deliverables\android\RelayHome-1.0-demo.apk'
.\scripts\verify-apk.ps1 -Apk $apk
.\scripts\start-emulator.ps1
$adb = '.\.relay-cache\android-sdk\platform-tools\adb.exe'
& $adb -s emulator-5580 install -r $apk
& $adb -s emulator-5580 shell am start -n org.relayhome.demo/.MainActivity
```

On later launches skip SDK setup and APK installation. Pair at `http://10.0.2.2:4317`. For a connected phone with USB debugging allowed, use the phone's serial from `& $adb devices` in place of SERIAL.

```powershell
& $adb -s SERIAL install -r $apk
& $adb -s SERIAL reverse tcp:4317 tcp:4317
& $adb -s SERIAL shell am start -n org.relayhome.demo/.MainActivity
```

Pair through `http://127.0.0.1:4317` on USB. Remove only the rehearsal mapping afterwards with `& $adb -s SERIAL reverse --remove tcp:4317`. A signature mismatch means another build uses a different signing key. Keep the original installation and recordings intact. Use a separate emulator profile or a build from the same signing key.

### Rehearsal and recovery

- **Sound check.** With audience consent, turn on Alert sound separately on the dashboard and Android. Scroll down on small phones. Check both readiness labels in the examiner portal. Run Kitchen smoke with both clients in the foreground. Listen for one tone per enabled device. Replaying the incident should remain silent. A stored sound record confirms the software path only. If silent, check local sound preferences, browser tab mute and device audio output before the viva.
- **Demo reset.** On the examiner screen select End for an active or paused trial, then Reset. Return to live on each viewer. The household resumes its ordinary schedule. Saved runs and pairing remain intact. For a separate empty session use the commands below with the existing demo stopped and pair new browser profiles. Exit that terminal after the session to restore defaults. This leaves the original database untouched. Phone history stays local, so use a new emulator profile for an empty cache.
- **No connection.** Check `Get-Service MongoDB` and `Invoke-RestMethod http://127.0.0.1:4317/health` from the laptop. If port 4317 is busy use `Get-NetTCPConnection -LocalPort 4317 -State Listen` and check the owning process. Close only your own earlier demo. Check the correct laptop address, fresh one-use codes and device role. The phone needs a reachable running laptop for live readings.
- **No graphics or score.** Verify Chrome graphics support, load the prebuilt site from the server and check the model path in .env.example. Use the packaged artifacts for the viva. A failed model load gives a rules-only view. Keep a copy of the original results before any training, visual or timing tests. Run those tests in a separate extraction since they replace evidence.

```powershell
$env:RELAY_MONGO_URI = 'mongodb://127.0.0.1:27017/relay_demo_' + [Guid]::NewGuid().ToString('N')
npm.cmd start
```

Follow the [three-minute script](deliverables/report/demo-script.md) and [acceptance record](deliverables/report/acceptance.md). For a trace, open [the recorded public snapshot](evidence/offline/replay.json). In apps/server/src/simulation.ts, observe generates smoke readings and advance appends the samples. In hazards.ts, updateIncidents calls detect. The shared smokeDecision checks two successive readings. At observations 8 and 9 the indices were 45 and 56. At 9 the service saved one incident, then publish in service.ts emitted the public snapshot to paired clients. Compare its ID in the dashboard, Android SQLite history and the replay. Moving back to observation 8 hides the incident. Returning to 9 exposes the same record without another notification.

### Check the laptop before presenting

Use the project root in a fresh PowerShell window after setup. These checks leave the existing demo database, Android history and measurement files untouched. Keep MongoDB running. The launch check starts the real server entry point on an available local port, compares the served files with the prebuilt client and checks both terminal pairing roles. The rehearsal opens separate Chrome profiles with internet access blocked in those browser processes. It uses a 1366 × 768 dashboard and a 360 × 800 touch viewport for faculty.

```powershell
npm.cmd --offline run test:launch
npm.cmd --offline run test:viva -- --timed --familiar
npm.cmd --offline run test:viva
```

The timed check waits for each cue in the three-minute script. The last command runs the unusual return without the speaking pauses. Both use real-time sensor ticks. Practise aloud with a teammate as well. Check that the person at the back of the room can read the labels and hear the enabled alert. The [outage rehearsal](#automated-offline-check) is separate and writes evidence, so use a spare extraction for that check.

### Back up and restore

In the original Git workspace, with the web build prepared, run `.\scripts\checkpoint.ps1 -Name backup01`. Choose a new name for every backup. The script checks each archived file and writes a companion SHA-256 digest. Keep the ZIP and its digest together on a second drive. The archive contains the prepared source, synthetic evidence and deliverables. It excludes credentials, signing keys, personal settings, SDK files, installed dependencies and live databases. Keep a second prepared installation on the presentation computer in case internet access is unavailable on the day.

To restore from a trusted backup, open PowerShell in the folder holding both files. Change the ZIP name as needed. This creates a new folder under your profile. Existing projects stay in place.

```powershell
$zip = (Resolve-Path '.\RelayHome-release.zip').Path
$expected = (Get-Content -LiteralPath "$zip.sha256" -Raw).Trim()
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) { throw 'Backup differs from its digest' }
$dest = Join-Path $HOME ('Relay-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
Expand-Archive -LiteralPath $zip -DestinationPath $dest
Set-Location $dest
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Finish the initial dependency installation before rehearsal' }
npm.cmd --offline run test:launch
if ($LASTEXITCODE) { throw 'Check local MongoDB and the extracted web build' }
npm.cmd --offline start
```

The installation step needs internet unless the local npm cache contains every locked package. To try the local cache in a **new extraction**, use `npm.cmd ci --offline --no-audit --no-fund`. If npm reports ENOTCACHED, complete the online install before leaving for the presentation. On an already prepared laptop use `npm.cmd --offline start` directly. Running npm ci again replaces installed dependencies.

### Academic source

Use a separate extraction for authoring. Keep editable copies of the institutional fields. The report, paper and slides open offline in Word, a PDF reader and PowerPoint. No authoring runtime is needed to present them. The following authoring commands require Microsoft Word, Windows Times New Roman, Python with pip, and the laptop dependencies above.

```powershell
npm.cmd run report:freeze
python -m venv .relay-cache\docs
$py = '.\.relay-cache\docs\Scripts\python.exe'
& $py -m pip install python-docx==1.2.0 Pillow==13.0.0 pypdf==6.21.4 openpyxl==3.1.5
& $py scripts/report.py
& $py scripts/paper.py
.\scripts\export-report.ps1
.\scripts\export-report.ps1 -Paper -OutputDirectory .relay-cache/paper-review
Copy-Item .relay-cache/report-review/Relay-Home-Report.pdf deliverables/report/
Copy-Item .relay-cache/paper-review/Relay-Home-Paper.pdf deliverables/paper/
& $py scripts/verify-report.py
& $py scripts/verify-viva.py
```

PowerPoint editing works directly in [the deck](deliverables/presentation/Relay-Home-Viva.pptx). For scripted regeneration, scripts/viva.mjs also requires the Codex desktop presentation authoring runtime. Set RUNTIME_NODE and RUNTIME_PYTHON to its executables, RUNTIME_NODE_MODULES to the directory containing @oai/artifact-tool and SKILL_DIR to the presentations skill directory containing container_tools. Run `.\scripts\build-viva.ps1 -Name review1`. Open .relay-cache/viva-final/review1.pptx and inspect each slide. Promote the checked deck and .relay-cache/viva/cues.json together to deliverables/presentation. These authoring tools are separate from the release.
