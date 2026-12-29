# Residential entrance evaluation | Blank worksheet

Use this form once for each authorized recording. **Copy the blank form outside the repository before filling it in.** Store it with the private video. Keep names, addresses, faces, file paths, camera credentials and personal schedules off the projector and out of Git.

The experiment asks whether the recorded-video Nano CPU pipeline detects inward crossings at one entrance. It does not evaluate identity, malicious intent, remote alert delivery or electrical faults. A private evaluation requires consent. Showing footage to examiners requires separate permission.

## 1. Fix the protocol before revealing predictions

| Field | Private entry |
|---|---|
| Anonymous clip code, date of review and consent scope | |
| Revision under test and analysis filename | |
| Duration in seconds, lighting, visibility and camera stability | |
| Fixed line endpoints, inward side, protected area and approach | |
| Decision for ambiguous crossings, missing video and occlusions | |
| Independent reviewer code and time when reference list was frozen | |

Prefer a continuous, constant-size H.264 MP4 of about 15 minutes. Keep the camera fixed and the floor visible on both sides. Use a separate pilot for positioning. Record the gate on a private still before revealing results. Do not count repeated public material as household evidence.

## 2. Label the original independently

Watch the unchanged video with no model output. Time each person’s feet crossing the line inward from the first frame. Keep two rows for two people even at the same instant. Also record exits, pass-bys, lingering, empty intervals, obstruction and uncertain cases. Add rows as needed. Do not invent absent scenarios.

| Start in seconds | End if interval | Observation | Inward reference? | Visibility or uncertainty |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |

Freeze the list of inward times in decimal seconds, separated by commas. Use up to three decimal places. A verified negative clip uses `none`. A missing reference list stays blank and cannot support an accuracy claim. If gaps make the full clip unscorable, document the problem before revealing results. The current viewer scores the entire file and cannot exclude selected intervals.

## 3. Run once on the prepared laptop

1. Double-click **Review-Hall.cmd**. Select the local original. Analysis uses the existing Windows CPU model at five samples per second, without audio or dispatch. The input limit is 30 minutes.
2. Wait for Recording to open. Select the original and the matching `.relay-cache/hall/recorded-….relay.json`. A mismatch ends the attempt. Recheck the pair without editing either file.
3. Choose **Adjust line and zone**. Apply the predeclared setup and point the arrow inward. Enter only the independent inward times in **Known entries in seconds**. Confirm the duration and labels.
4. Select **Reveal analysis** once. Record the first result even if it missed a crossing. Visit each event and use **Clear view** to compare the original. Later reviews after changing the gate or labels are exploratory. Opening the file again does not make it unseen.

## 4. Record the outcome privately

| Quantity | Result |
|---|---|
| Observed duration in seconds and processing time | |
| Reference count and timestamps | |
| Predicted crossing count and timestamps | |
| Matched crossings | |
| Extra crossings and timestamps | |
| Missed crossings and timestamps | |
| Precision, recall and extra crossings per observed hour | |
| Failure, timing mismatch or unscored reason if applicable | |

The scorer processes references in order. It assigns the earliest unused prediction in the inclusive interval from 0.4 seconds early to 1.6 seconds late. Reconcile references = matched + missed and predictions = matched + extra. Precision = matched / predictions. Recall = matched / references. Use “undefined” for a zero denominator. Extra crossings per observed hour = 3,600 × extra / observed seconds. Give the raw count and exposure alongside the rate. A short observation cannot establish all-day reliability.

For an authorized presentation, distinguish recorded playback from live capture. If projection is not permitted, keep the private review closed and use the isolated simulation or an approved research recording. Never publish the filled form, personal video, analysis file or private metrics.
