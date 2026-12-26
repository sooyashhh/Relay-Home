# Relay Home 1.9 | Smart Home Security and Emergency Alert System

Historical baseline. Use the [1.10 live check guide](anti-spoofing.md) for current enrollment, matching, replay warnings and limitations.

## Start with the camera you have

No pairing is required. Use the packaged **Relay Home 1.9.exe** on Windows or the **RelayHome-1.9.apk** development package on an ARM64 Android phone. The academic simulation remains separate. The regular web development server cannot load the Windows camera worker.

1. Open **Set up camera**. Enable the laptop webcam or choose a phone lens and tap **Preview lens**.
2. Choose **Door**, **Window**, **Valuable** or **Entrance** for the original area check. **Detect people** starts enabled when setting up the camera. It monitors the full view, including space outside the box. Turn it off to use just the area check.
3. Enable **Match family faces** only with permission. Have one willing participant face the lens alone in even light. Keep the full face in view, close enough to see both eyes clearly. Hold still for several samples. Type a nickname and select **Save with permission**. Use a different nickname per person. Up to 12 profiles are supported per device.
4. Each camera device needs its own enrollment. The other device never receives the profile. To withdraw consent, disarm, open the family controls and choose **Remove** beside the nickname. Confirm removal on every device where the person was enrolled. Switching the feature off pauses comparison and preserves saved profiles.
5. Return the camera to its fixed position. Use a closed door or window for the reference. Keep the view clear while arming with a six-digit PIN. Choose **Keep watching in the Windows tray** or **Start background watch** if needed. A preview alone does not raise alerts.
6. For one expected passage in Door mode, independently confirm who is there. Use **Allow one visitor** with the PIN before a crossing. This covers one detected crossing in 30 seconds. Other evidence, including an unconfirmed person alert, can still raise an alarm and cancel the allowance. A family match never gives permission or clears alarms.

## How to read alerts

| Observation | Result | What the resident should know |
| --- | --- | --- |
| Consistent match to one enrolled profile | Possible family match | The local preview or phone management screen can show the nickname. History contains a generic entry. No person alarm for that match. Other checks remain armed. |
| Clear face with a low score against every saved profile | Face not matched | Check the visitor. An enrolled family member can fail to match. |
| Person with no readable face, no profiles, ambiguous similarity or matching off | Person detected, identity unconfirmed | A back view, mask, glare or distance can cause this. The app cannot infer intent. |
| Multiple detected bodies or faces, or inconsistent face and body locations | Multiple people | Check everyone. One known person cannot approve a group. The detector can merge people or count one twice. |
| Face analysis or profile storage fails | Analysis unavailable | A separate body detector can still warn if it runs. A failure of the process or person model itself leaves only the independent area and feed checks. |
| Camera is moved, blocked, lost, or stops producing frames | Existing view or interruption warning | Examine the camera and the active watch. Recognition cannot restore visibility. |

Alerts are latched by category per armed watch. A later different category can still arrive. Repeated sightings of the same kind do not create a continuous visitor log. Review the scene and disarm before starting a fresh watch. Phone background history retains 20 local entries and the Windows UI shows the last 30 stored events. The optional link sends generic camera events to the laptop. Laptop-to-phone alarm delivery excludes routine family matches.

## Design and data handling

- The Windows app passes a sampled, padded colour frame from its private camera page to a separate local Node process. The tray uses the same inference path. The Android preview uses the displayed image. The Android foreground service copies colour planes from Camera2 and rotates them for the lens and display. Processing runs on a dedicated executor. Busy analysis drops intervening samples.
- [YOLOX Nano](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/demo/ONNXRuntime/README.md) detects the COCO person class. Optional [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) locates faces and five landmarks. The app aligns a single sufficiently large, front-facing crop and uses [SFace](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface) to produce a normalized 128-value descriptor. ONNX Runtime runs the packaged models locally. [Model sources, licenses and digests](../../apps/vision/SOURCES.txt) accompany the binaries.
- Enrollment averages three recent, mutually similar samples. It refuses multiple detected faces, stale samples, similar existing profiles and reused names. An enrollment can still be wrong if another person is missed or someone presents an image. Protect the unlocked device. The watch PIN protects disarming and visitor approval, not access to an already unlocked profile manager.
- Samples are requested roughly once per second. The person threshold is 0.48 and face detection starts at 0.78. A usable face also needs score 0.88, geometry, exposure and contrast checks. Cosine similarity of at least 0.52 with a lead of at least 0.09 over the next profile is a candidate match. Below 0.36 is an unmatched candidate when profiles exist. The middle range stays uncertain. These are engineering starting values, not calibrated probabilities.
- A family label needs three consistent observations. Other categories normally require two. Continuing unstable observations can produce a generic person alert. Gaps over 3.5 seconds reset votes. An analysis timeout can raise a separate warning. The area and feed checks operate independently at their earlier rates.
- Processed colour frames and transient comparison vectors are held in memory. The app has no image archive and makes no microphone request. A saved nickname and descriptor are sensitive biometric data. Windows uses current-user DPAPI under the local Relay Home folder. Android uses an AES-GCM key in Android Keystore and an app-private, no-backup file. No saved templates or names enter notifications, alert history, the Wi-Fi protocol or the release archive. Clearing a profile cannot erase a prior generic event.
- The app cannot authenticate identity, detect liveness, establish theft, confirm a damaged lock or broken glass, dial emergency services, unlock a door or guarantee continuous operation. It is a development build. No new runtime, hardware, overnight or accuracy tests were performed for 1.9.

## Edge cases and next field checks

These are planned checks, not observed results. Use authorized scenes, willing participants and no dangerous actions. Record misses, false warnings and wrong matches separately.

| Case | Intended behavior and remaining risk |
| --- | --- |
| Parent, sibling, relative visiting for the first time | A saved profile can match. An unenrolled relative may trigger a warning. Similar relatives and twins can be confused. Confirm independently. |
| One family member followed by another person | A visible group warns. A later distinct unconfirmed person or another crossing can also warn. Tight spacing or occlusion can merge tracks. |
| Knock, delivery, person walking outside a window | A person in the full view can alert even without a crossing. Position the camera carefully or disable full-view detection for a busy public-facing scene. |
| Brief run, crawling, child, seated person, reflection, pet or mannequin | A short or partially visible subject may be missed. Reflections or objects can produce false detections. Compare both area and person alerts. |
| Night, glare, glasses, headwear, changed appearance, side view | Poor quality should lead to uncertainty. False matches and misses are still possible. Measure performance for each participant, camera and lighting condition. |
| Printed photo, screen replay or face on a poster | There is no anti-spoof validation. A false family suggestion can suppress a person-only warning. Never use it to grant access. |
| Closed lens cover, camera rotated, disconnected or occupied by another app | Check the independent view and loss warnings. Confirm no stale match remains after restarting. An ordinary camera cannot see through an obstruction. |
| Background service killed, permission revoked, phone rotates or locks, laptop sleeps or lid closes | Check real hardware. Battery policy, camera restrictions and sleep can interrupt monitoring. Reopen and rearm after a stop or reboot. |
| Wi-Fi failure or old app version on the other device | Local monitoring is independent. Remote delivery can be delayed or unavailable. Use matching 1.9 builds and check delivery after reconnecting. Pairing is deferred. |
| Wrong PIN, approval expires, second passage, simultaneous damage and family match | Verify no profile grants entry. Review all event categories. A generic family event must not overwrite an alarm. |
| Device storage unavailable, corrupted profiles, model error or slow inference | Expect a visible fault, continued regional monitoring and no presumed match. Confirm the warning, profile removal and recovery under real storage conditions. |
| Several hours of use | Measure battery, heat, latency and missed events. The older overnight connection check measures contact only. It does not prove camera coverage. |

## Open-source references

[Frigate](https://docs.frigate.video/configuration/face_recognition/) describes comparing several face observations before labeling a tracked person. Relay Home uses simpler consecutive decisions without persistent person tracks. Tracking and per-camera calibration are useful next steps.

[Viseron](https://github.com/roflcoopter/viseron) is a local camera recorder with motion, object and face analysis. It is a reference for separating independent camera checks. Relay Home does not require its Docker service or retain a video archive.

[CompreFace](https://github.com/exadel-inc/CompreFace) offers a separate recognition service with an API. Running that service would add a dependency for the user. Bundled inference keeps the phone independent and the Windows launcher self-contained.

These references informed the design. None of the three servers is installed or contacted by Relay Home.
