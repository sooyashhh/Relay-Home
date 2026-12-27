# Relay Home
## Smart Home Security and Emergency Alert System

This is the Phone Camera edition. It runs on a Windows x64 laptop with Chrome or Edge. The Android and iPhone homeowner screens use the same browser app. No ChatGPT account is required to run Relay Home.

### Open Relay Home

1. Extract the entire ZIP. If an older Relay Home is already running, disarm your test watch and choose **Exit Relay Home** in the tray.
2. Double-click **Relay Home Phone.exe**. The first start prepares the private hub and database. Keep the laptop awake.
3. Open **Home app & browser access**. To try this on the laptop, choose **Open home app on this laptop**. In the first window choose **Show browser code**. Enter it once in the new tab.
4. In Home, review the watch state. **Activity** lists incidents. **Hub** shows devices, laptop power and install instructions. **Lab** contains the isolated electrical circuit and 3D practice home. Keep real recipients disconnected during demonstrations.

### Pair a phone on home Wi-Fi

You can skip this until you are ready. No Tailscale account or VPN is required. Do this only on a home network you control, with your own laptop and phone. Network access starts off.

1. Join the same home network on both devices. On the laptop open **Home app & browser access** and choose **Enable home Wi-Fi**. If several connections appear, select the one for your home. If you previously enabled Tailscale, **Switch to home Wi-Fi** disconnects the old browser link first.
2. The first time, choose **Show certificate file**. Transfer just the selected .cer from your own laptop using a trusted method such as USB or your private file transfer. This public certificate lets your phone verify the laptop. Installing a root certificate changes phone-wide trust. Do not use a file sent by someone else. Compare the name and SHA-256 fingerprint under **Check the certificate** where available. Stop if unsure. The hub discards the issuing key after signing this one server.
3. On Android, search Settings for **Install certificate**, select **CA certificate**, then select the file. On iPhone, open the file, review and install the profile under **Settings → General → VPN & Device Management**. In **General → About → Certificate Trust Settings**, enable full trust only for the matching Relay Home certificate. Menus vary. Some managed phones block this. Never continue past a browser certificate warning.
4. Choose **Show QR code** on the laptop. Scan using the phone camera and open in Chrome on Android or Safari on iPhone. Check that both screens show the same number. Select **Approve device** on the laptop only for your matching request. Each invitation expires after 90 seconds. Request a fresh one if needed. The laptop browser code is for local access.
5. On iPhone, tap **Share → Add to Home Screen**, enable **Open as Web App** if offered, then tap **Add**. On Android use Chrome’s **Install app** or **Add to Home screen**. If the new icon asks to connect again, select **Scan laptop QR** inside the app and approve a new code. The scanner uses your camera only when requested. It reads the code locally.
6. Browser access lasts up to 30 days. To remove a lost phone, refresh **Authorized devices**, identify its label and time, then choose **Remove device** and confirm. Revoke all if unsure. Revocation cannot recall already displayed information. The native Android receiver uses its own setup.

### If a phone cannot connect

- Keep the laptop awake and use the same trusted home network. Check guest isolation, clock settings and Windows Firewall. Allow only the private home network where appropriate. Do not turn off the firewall or forward ports. If Windows starts before Wi-Fi, allow 30 seconds and refresh devices.
- Access is tied to the laptop’s adapter and local address. If your router changes the address or the one-year certificate expires, turn off access in **Manage Wi-Fi access**, remove the old phone certificate and repeat setup. Reserving the laptop address on your router can prevent address changes. Turn off access before using shared networks.
- A certificate warning means stop and check the certificate, address and dates. To retire a hub, turn off Wi-Fi access, then remove that Relay Home profile or user CA from every phone. For managed HTTPS, see evidence/entry/session-2.md. Existing Tailscale installations are an optional alternative.
- See [Apple certificate trust](https://support.apple.com/en-us/102390) and [Android certificate settings](https://support.google.com/pixelphone/answer/2844832?hl=en).

### Use an iPhone or Android as the live camera

1. Pair the browser over home Wi-Fi as above. Open **Home** in the approved phone browser. The native Android APK is optional and has a separate camera link and notification setup.
2. Choose **Rear camera** or **Front camera**, tap **Use this phone as a camera**, then allow camera access. Video goes to your laptop and can be viewed by other approved browsers. Remove any browsers you no longer trust before sharing. Audio is off. Use only a location and people you have permission to film.
3. Your phone shows the frames returned by the hub. The laptop’s security home automatically shows a preview. You can also open the homeowner app in a second approved browser. If another source is in use, disarm it and stop its preview first. Only one source can own the watch.
4. Set the phone on a stable surface. Choose **Watch for** on the camera phone. Use **Inward entry** for pass-by versus entry testing. Position the line across the approach and aim the arrow into the shaded area. Keep the floor and feet visible on both sides. Tap **Flip direction** if needed. In other modes tap the preview to position the box and adjust **Area size**.
5. Open **Detection & privacy** for Home, Away or Night sensitivity. Family hints and replay checks use profiles enrolled on your laptop. They are optional and cannot establish identity or guarantee spoof rejection. A possible family match never disarms the watch. The optional fall warning is a reason to check on someone. Photos default off. Opting in saves only restricted incidents under the Windows account, up to 20 encrypted JPEGs for suspected tampering, replay or repeated attempts.
6. For a quiet trial select **Quiet hub** and disconnect notification recipients. Choose **Arm entrance** or **Arm watch**, set a private six-digit PIN and confirm. This is the real camera path. An alert can reach configured recipients. **Acknowledge** records review. **Disarm watch** with the PIN ends this watch and sharing.
7. While armed, keep Relay Home visible and your camera phone unlocked. Keep both devices awake and on the same trusted network. Moving, rotating, locking or backgrounding the phone can interrupt monitoring. **Stop sharing** cuts video immediately. This leaves an armed watch in a feed fault. Return to the same browser, restore the phone’s original orientation and select **Resume camera**. If the original session is gone, disarm with the PIN on the laptop and set up again. To switch lenses, disarm first.
8. The hub samples up to five frames per second at a maximum 416 pixels on the longer side. Use a strong local Wi-Fi connection. Upload traffic can reach about 28 Mbit/s for square frames. Preview is sampled and may lag. If permission is denied, allow camera access in the browser, close other camera apps and return to Home. On an older installed app, reopen it online to load the updated controls.

### What to try safely

- **Inward entry** tracks people. Walk past outside the line, then walk across and pause inside. Check for one explained event. An isolated person or motion should stay quiet. A missed approach, hidden feet or overlapping people can lead to errors.
- **Door activity** and **Window activity** use a closed opening as a baseline. Watch for crossings, repeated activity and sustained changes near the opening. Only Door offers **Allow one visitor** with a PIN for a single qualifying passage within 30 seconds. Other alerts remain active. Do not damage the opening.
- **Valuable moved** compares the area against its initial appearance. Move a test object and wait several seconds. **Motion in a zone** looks for sustained movement. Outside directional mode, person, group, lingering and repeat-visit alerts can also occur. A changed view cannot establish theft.
- For a feed fault test, choose **Stop sharing** while armed, review the interruption on the laptop and resume. For an obstruction check cover the lens briefly. Do not test with emergency services or unsuspecting recipients.

### Check your entrance line

Place the line across the entire opening. Try walking around its endpoint, then across the line. Only a crossing through the line into the protected area should trigger an entry alert. On a feed interruption the tracker starts fresh, so repeat the whole approach after recovery.

Allow space around people in the frame. Overlapping people can appear as a single person. In the Phone Tracking edition, see evidence/entry/caviar-study.md for the recorded-video comparison and missed crossings. Check the placement with a consenting volunteer before relying on it.

The Crowd update keeps a second tracking estimate when people briefly overlap. It can still miss people, especially in groups or at a distance. In the new lobby test it caught just one of eleven virtual crossings. Do not use this as a headcount or the only safeguard at an entrance. Read evidence/entry/crowd-study.md for both locations and evidence/entry/cctv-performance.md for the virtual camera test. The Windows app monitors one active camera. The developer tests ran separate test hubs.

### Connect CCTV

1. Connect the laptop to the same trusted home network as your camera or recorder. The Windows app includes FFmpeg. There is no decoder download or separate installation.
2. On the laptop, open **Set up camera** or **Theft watch**, then **Network camera or recorder**. Select your home network and click **Find my cameras**. Only search networks you manage.
3. Choose the recorder, enter its view-only ONVIF account and choose **Show channels**. Preview the desired channel. Confirm it is the right entrance.
4. Select **Save this camera** if desired. This keeps one connection encrypted under your Windows account. **Open saved camera** previews it again. **Forget saved camera** removes the saved copy. The current watch must be stopped to change the connection.
5. Include the approach and floor on both sides of the door. Drag the white line across the threshold and point the arrow inward. Adjust the protected zone. Check the view with a consenting volunteer. Set a private six-digit PIN, choose the sound setting and arm.
6. Use the homeowner app to review. **Acknowledge** marks review and keeps monitoring active. **Disarm** requires the PIN. RTSP monitoring continues with the browser closed while the hub is running. A reboot starts disarmed. Reopen the saved camera and arm again.

**If no cameras appear**, enable ONVIF and local streaming on the recorder, verify its clock and account, and check that guest Wi-Fi is not separating devices. Compatible models need local WS-Discovery, ONVIF Media1 with UsernameToken and a same-host private IPv4 RTSP feed. Check the exact model and firmware. Hikvision, CP Plus and Mi brand names alone do not establish compatibility. Cloud-only cameras may expose no local stream. Try **Advanced · RTSP address** for a known private channel or use a supported capture input. Some streams travel unencrypted. Keep them on trusted networks.

### Before relying on it

- Automated checks used isolated browser profiles, scripted movements, test messages, a loopback recorder and a separate image fixture. No household camera or phone was paired. QR and camera timing targets require real-user trials.
- Physical camera performance, locked-phone receipt, overnight operation, charger transitions and reboot behavior still require a supervised trial. A detection is a prompt to review evidence. The system cannot determine criminal intent.
- Browser updates require an open app. The simulated lab has no connection to electrical equipment. SOS does not contact public emergency services.
- The laptop remains the processing hub. Do not expose it by forwarding router ports.

### Rollback and evidence

Disarm the test watch, remove test grants, forget any test camera and exit from the tray. Preserve the data directory. Reopen the earlier Relay Home WiFi.exe if retained. The earlier WiFi build supports QR access and CCTV but lacks this phone publishing feature.

The optional Android folder contains a local **debug** APK for later device testing. It is separate from the browser app. No APK is required for QR pairing and iPhone users do not install an APK.

This Phone Camera guide supersedes the earlier setup instructions in the Session 3 documents. The archive includes the engineering report, research paper, editable viva slides, raw study tables and examiner script. Each academic file is a draft for review. Use the recorded checks separately from the interactive lab. Do not show real passwords, pairing codes or footage during an examination.

Reference guides are available from [Apple](https://support.apple.com/guide/iphone/iphea86e5236/ios), [Tailscale](https://tailscale.com/kb/1153/enabling-https) and [ONVIF](https://www.onvif.org/profiles/profile-s/).

