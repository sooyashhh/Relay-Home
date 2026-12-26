# Relay Home 1.10 | Photo and video replay protection

Historical 1.10 guide. See the [1.11 automatic recognition guide](automatic-family.md) for the current watch. The randomized check described below is now used for enrollment only. The [1.9 camera notes](person-camera.md) document the earlier matching logic.

**Development status** — No camera, image, video, model inference, accuracy, overnight or pairing tests were run for this release. These are implemented decision rules and planned checks. No measured spoof resistance or guaranteed liveness is claimed.

## Use the live check

1. Open **Set up camera** in the packaged Windows app or the Android app. Choose the laptop webcam or a phone lens. Open the preview. Pairing is optional.
2. With the person's consent, enable **Match family faces**. Enter a nickname first. Have one person face the camera directly in even light, with the whole face visible. Keep the camera still.
3. Follow the three prompts using your own left and right. For a turn, point your nose slightly to the side. For a tilt, bring an ear a little closer to the named shoulder. Keep both eyes visible. Hold each position until the prompt changes, then look straight ahead again. Avoid exaggerated movements.
4. Stay centered after the third movement. Choose **Save with permission** when it becomes available. The opportunity expires. The check has to be repeated if it expires or the scene changes.
5. Repeat separately on each device. Disarm and use **Remove** to delete an old profile. Existing 1.9 profiles are preserved and still need a fresh live check for a name. If their original enrollment is uncertain, remove and enroll them again.
6. While armed, keep the active watch screen open for prompts. For Windows tray monitoring, reopen Relay Home and open the watch. For Android background monitoring, open **Manage watch**. The private status area can suggest a nickname only after the live check. A phone receiving alerts does not display the other camera's prompts or nicknames.

If a user is unable to perform the movements, use **Detect people** with family matching off and independently verify anyone expected. Liveness is optional for the basic watch. The camera does not operate a lock, authorize entry, contact emergency services or prove that someone is committing a crime.

## What the watch does

| Situation | Decision |
| --- | --- |
| Repeated strong signs of a printed or displayed face | A **Possible photo or video replay** warning can be raised. The sequence and enrollment samples are discarded. The app cannot tell which medium was used. |
| Face is distant, clipped, uncertain or poorly lit | No family label or enrollment. The person detector can still warn. Move closer and improve lighting. |
| Movement check is pending, expired or ignored | The watch can warn about an unconfirmed person before a check finishes. A later family suggestion never clears an earlier warning. |
| Locked screen, closed tray window or no one following prompts | The independent person, area and feed checks continue while the watch runs. With family matching enabled the frame classifier can still flag suspected replay. Background monitoring does not grant automatic family status. |
| Wrong movement, subject swap, missing face or multiple faces | Progress is discarded when the detector sees the change. Multiple people can raise a separate alert. Closely overlapping people may be missed. |
| A clear face differs from all saved profiles | The earlier unmatched warning remains available. This does not establish that someone is a stranger. |
| Model failure or bad output | The affected face check cannot approve a name or new profile. Analysis failure is reported separately. The independent body and regional checks can continue if their own inputs are available. |
| Completed movement check and three consistent matches | A possible family name appears on the local camera screen. History receives a generic event. The PIN and separate visitor approval remain required. |

The watch retains its one-alert-per-category behavior until disarmed. Preview alone does not send an alarm. The generic replay event uses the same local history, Windows tray, Android notification and optional paired alert routes as other camera warnings. Use 1.10 on both devices before linking. Earlier releases may reject new event types.

## How the checks work

- The [Open Model Zoo anti-spoof-mn3 model](https://docs.openvino.ai/2023.3/omz_models_model_anti_spoof_mn3.html) is an RGB binary image classifier. The [upstream manifest](https://github.com/openvinotoolkit/open_model_zoo/blob/master/models/public/anti-spoof-mn3/model.yml) defines the original ONNX layout and input scaling. [Sources and digests](../../apps/vision/SOURCES.txt) accompany the MIT notice. There is no online verification service.
- Windows and Android resize the single detected face to 128 by 128 and apply the original model's RGB normalization. The second output is the spoof score. An input must have a sufficiently large, confident face box, a score at most 0.15 and a usable face descriptor to advance. Scores at least 0.65 on two consecutive observations can trigger the replay warning. Scores between those cutoffs stay uncertain. They are not calibrated risk percentages.
- A new sequence draws three different prompts from left turn, right turn, left tilt and right tilt. Every sequence requires both a turn and a tilt. Relative nose displacement along the eye line estimates a turn. The eye line angle measures tilt. Translation and uniform scaling of a flat photograph alone should not complete the sequence. A neutral pose is required between movements.
- Every accepted frame must remain similar to the initial face. Large changes of scale or position, an inconsistent descriptor, an unexpected clear movement, a gap over 3.5 seconds, a step exceeding 8.5 seconds or a sequence exceeding 45 seconds discard progress. The completion window lasts 15 seconds from the final return to center. Enrollment requires three recent, consistent front-facing descriptors and the newest must be no more than 2.6 seconds old.
- Three final descriptors must independently select the same profile with cosine similarity at least 0.52 and a lead of at least 0.09 over the runner-up. Only the post-challenge descriptors are used for new enrollment. A successful save consumes the check. Prompts, scores and landmarks stay in process memory. Encrypted enrollment and generic history storage remain separate.

## What still needs evidence

A normal RGB webcam has no trusted depth signal. Reflections, a low-resolution or mirrored lens, lighting, limited movement, lookalikes, cleverly manipulated media, real-time synthetic video or a compromised camera feed can cause errors. The model is a screen for suspicious appearances, not proof of a living person. The randomized sequence adds a time-dependent check. Neither should be used as an access credential.

When the user authorizes verification, start with controlled, consensual scenes. Do not send face recordings to others.

| Pending field check | Evidence to collect |
| --- | --- |
| Genuine participant on laptop and both Android lenses | Record direction mapping, successful completion time, restarts, false replay warnings, wrong names and rejects per lens and lighting condition. |
| Printed photo, displayed still, prerecorded clip | Record whether either enrollment or a name was possible, whether a generic person warning arrived, and whether a replay warning appeared. A missing replay alert is different from a false family match. |
| Swapped participant, two faces, covered lens, interrupted stream, wrong direction, expired save, interrupted app | Confirm that no stale sequence, name or enrollment sample carries over. Check the regional and feed warnings independently. |
| Camera service, tray, locked phone, lost link and interrupted analysis | Confirm no unobserved challenge completes, no names appear in notifications, and local alerts survive where the platform permits. Pair only when ready. |
| Several hours of real use | Measure energy, heat, memory, frame gaps and alert latency. The existing connection-only overnight check cannot demonstrate camera reliability. |
