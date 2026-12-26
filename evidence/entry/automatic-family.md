# Relay Home 1.11 | Hands-free family recognition

## Everyday use

Open **Set up camera**. With permission, switch on **Detect people** and **Match family faces**. Existing local profiles are available on the device where they were saved. Each device has its own profile list. No Wi-Fi link is needed for local recognition.

For a new member, open the preview and choose **Add family member**. Enter a nickname, follow the three movements, return to center and choose **Save with permission**. The enrollment step still uses the randomized challenge from [version 1.10](anti-spoofing.md). The ordinary preview and the armed camera never request those movements. Removing a profile or turning matching off does not require a movement check.

For a watch, aim the camera and arm with the usual six-digit PIN. Use **Keep watching in the Windows tray** on a powered, awake laptop, or **Start background watch** on Android. Background recognition does not depend on the screen displaying the watch. The live screen can show a possible nickname. Hidden monitoring, event history, notifications and the optional device link use generic event types. No profile or raw frame is sent to another device.

Choose **Family** in Windows Activity or Android Recent camera activity to see possible matches. **Alerts** lists security warnings. **All** includes normal events. The phone's recent list covers its background camera. The Windows list covers its own watches and linked phone events. This is a record of event categories, not a log of every person. Repeated events of the same kind are normally recorded only once per armed watch.

## How the camera decides

| Situation | Intended result |
| --- | --- |
| One visible person matches the same profile across four good observations | Quiet **Possible family match** event. No additional person alarm for that match. |
| A promising match ends before enough observations | No family name. Two or more pending observations can produce an unconfirmed person warning when the subject leaves or the view is lost. |
| A covered face, a very distant face, an ambiguous profile or an inconclusive replay score | No family name. The person detector can still alert. |
| Repeated suspicious frames | **Possible photo or video replay**. Even one strong spoof score interrupts matching and starts an eight-second hold on automatic matching. |
| Multiple visible people or a mismatch between face and body location | Group warning. A recognized relative cannot vouch for someone else. |
| Unavailable face model or unreadable profile storage | No family suggestion. Report degraded analysis and continue independent detection when available. |
| Door crossing, window change, movement in the region, item removal, tamper evidence or feed loss | Independent area and feed checks remain active. A family suggestion does not cancel an alarm, grant visitor approval, unlock anything or disarm the camera. |

The first few seconds of an apparent family match may display **Checking family match**. The camera needs a clear face and sufficient light. A person alert can occur before or after a possible match if the view is uncertain. A camera that misses a person entirely cannot warn about them.

## Evidence used in each decision

The local [anti-spoof-mn3 classifier](https://docs.openvino.ai/2023.3/omz_models_model_anti_spoof_mn3.html) evaluates individual face crops. The [model list](../../apps/vision/SOURCES.txt) records provenance. The Windows and Android implementations use the same rules.

- Each accepted face has a spoof score at most 0.15. Across four samples the mean must be at most 0.09. A strong individual spoof score of 0.65 or higher clears the automatic evidence. The movement challenge remains required to create profiles.
- Each sample must select the same enrolled profile with cosine similarity of at least 0.57 and a margin of at least 0.12 over the runner-up. The camera rejects large jumps in position, scale, or identity. Very similar repeated descriptors above 0.99995 do not advance a fresh match.
- Four recent observations must span 1.8 to 6 seconds. The interval between samples must be 420 to 2600 milliseconds. There is no reusable session pass. While a face stays visible, the camera reevaluates a rolling window.
- Relative nose and mouth landmarks are measured along and across the eye line, normalized by eye spacing. The camera looks for small variations without requesting a turn. A near-static view may remain unconfirmed. Landmark measurement noise or a moving video can also produce variation. This is a supplementary signal, not depth or proof of life.
- The scoring window is held in process memory. New enrollment is isolated from routine recognition. An automatic score cannot be used to save a profile, change a PIN or authorize a crossing. Stale live labels expire while a camera waits for fresh analysis.

## What remains unverified

There were no runtime, model, camera, replay or pairing tests for this version at the user's request. The cutoffs are starting values. They do not establish reliability. Passive screening is less resistant to a prepared recording than an unpredictable interactive challenge. A single RGB camera can be fooled by a convincing replay or a lookalike. Use independent confirmation for access decisions. [NIST's passive presentation attack evaluation](https://pages.nist.gov/frvt/html/frvt_pad.html) describes the scope of software-only evaluations. It does not evaluate Relay Home.

When verification is authorized, first compare Windows and Android decisions on the same controlled inputs. Then evaluate front and rear phone lenses, laptop foreground and tray. Include a consenting enrolled participant, an unenrolled participant, similar-looking relatives, printed photos, moving screens, a genuine user standing still, a subject swap, multiple occupants, a partially blocked lens and a stalled feed. Record misses and false matches separately from false replay warnings and time to alert.

Require no enrollment from automatic evidence, no family label from the replay cases, no stale name reuse, no nicknames in shared events and no interference with door, item or camera-loss warnings. Pair only when the user is ready. Later confirm real notification delivery, reconnection and overnight camera operation separately from the existing connectivity check.
