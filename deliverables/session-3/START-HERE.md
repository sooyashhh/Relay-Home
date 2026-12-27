# Relay Home
## Smart Home Security and Emergency Alert System

This is the local Session 3 Windows build. It runs on a Windows x64 laptop with Chrome or Edge. The Android and iPhone homeowner screens use the same browser app. No ChatGPT account is required to run Relay Home.

### Open Relay Home

1. Extract the entire ZIP. If an older Relay Home is already running, disarm your test watch and choose **Exit Relay Home** in the tray.
2. Double-click **Relay Home Session 3.exe**. The first start prepares the private hub and database. Keep the laptop awake.
3. Open **Home app & browser access**. To try this on the laptop, choose **Open home app on this laptop**. In the first window choose **Show browser code**. Enter it once in the new tab.
4. In Home, review the watch state. **Activity** lists incidents. **Hub** shows devices, laptop power and install instructions. **Lab** contains the isolated electrical circuit and 3D practice home. Keep real recipients disconnected during demonstrations.

### Add a phone when ready

1. Use the laptop and phone on an authorized private connection. A phone browser needs a trusted HTTPS address. If the laptop already shows **Show QR code**, skip to step 3.
2. For the automatic option, use Tailscale on both devices signed into the same private network with HTTPS certificates enabled. Select **Enable private phone access** on the laptop. The Windows client finds the address and requests a certificate. Its DNS name appears in public certificate logs. This step requires internet for initial certificate issuance and may require a network administrator. Tailscale is optional, separately installed and was not provisioned by this build. An existing trusted local HTTPS installation also works.
3. Select **Show QR code**. Use your phone’s Camera app to scan and open the link. Check the six digits on both screens. Click **Approve device** on the laptop only for your own matching request. The invitation lasts 90 seconds. A scan alone gives no access.
4. **iPhone** — In Safari, tap Share, then **Add to Home Screen**. Enable **Open as Web App** if offered and tap **Add**. Open the new icon. If it asks to connect, request a fresh browser code on the laptop. Safari and the installed app can have different storage.
5. **Android** — In Chrome use the menu and **Add to Home screen** or **Install app**. The native Android receiver is separate and needs its own pairing for background notifications.
6. To remove a lost phone, open **Home app & browser access** on the laptop. Refresh the list, identify the device by label and time, then choose **Remove device** and confirm. Revoke all if uncertain. Hub access expires after 30 days. Already displayed information cannot be recalled from an offline device.

**If pairing stalls**, cancel the invitation, reconnect both devices to their private network and generate a new code. Check that the laptop is awake. The app retries after a connection loss. If the browser warns about the certificate, stop and fix trust. Never bypass the warning. A bare home Wi-Fi connection cannot provide a trusted web certificate automatically. For a private LAN with a managed certificate, see evidence/entry/session-2.md in this archive.

### Connect CCTV

1. Connect the laptop to the same trusted home network as your camera or recorder. The network video path needs FFmpeg available to Windows. It is a separate dependency. If no preview appears, check this before changing the recorder settings.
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

Disarm the test watch, remove test grants, forget any test camera and exit from the tray. Preserve the data directory. Reopen the earlier Preview or Session 2 executable if retained. Older versions do not support the new recorder and QR setup.

The optional Android folder contains a local **debug** APK for later device testing. It is separate from the browser app. No APK is required for QR pairing and iPhone users do not install an APK.

The archive includes the engineering report, research paper, editable viva slides, raw study tables and examiner script. Each academic file is a draft for review. Use the recorded checks separately from the interactive lab. Do not show real passwords, pairing codes or footage during an examination.

Reference guides are available from [Apple](https://support.apple.com/guide/iphone/iphea86e5236/ios), [Tailscale](https://tailscale.com/kb/1153/enabling-https) and [ONVIF](https://www.onvif.org/profiles/profile-s/).
