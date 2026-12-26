# Entry security in 1.7

Use **Open simulation** on the private Windows screen. The resident screen receives readings, evidence and simulated incident messages. The examiner chooses which events happen. [Scenario menu](drills-light.png) · [Home](home-light.png) · [Narrow layout](home-dark.png) · [Camera choice](camera-dark.png).

## What to demonstrate

| Scenario | What the examiner can observe |
| --- | --- |
| Visitor at the door | The bell is a request for review. Confirm a relative or decline entry. A time-of-day score cannot identify the visitor. |
| Forced front door | A single impact, repeated impacts, a damaged latch, a contact opening and a crossing appear as separate observations. |
| Window entry | The sash moves and occupancy increases without a front door crossing. |
| Broken glass | Glass damage can raise a warning before anyone enters. |
| Attempted break-in | The visitor leaves. The latch still needs repair. |
| One approval, two people | The approved crossing and the person following it are separate events. |
| Door left open | An inside release stays open for five simulated seconds. A closed, secure contact can clear this warning. |
| Unverified crossing | Someone crosses after a release from inside without a visitor approval. |
| A knock and departure | One vibration without damage does not establish a forced entry. |
| Contact failure | A lost reading is unknown. Restoring the sensor supplies fresh evidence. |
| Expired approval | Confirmation expires after five simulated seconds without a crossing. The examiner can confirm again or decline. |
| Choose each event | Select only actions relevant to the current contacts, then inspect the consequences. |

## How the evidence works

The examiner’s browser schedules one step every 1.55 seconds for readability. Each accepted step represents one simulated second. The server validates the current run and sequence, applies the action and records a sample. The rule engine evaluates the recorded observations. It receives no scenario name or answer key. An open incident retains its original evidence and ID while the current assessment updates. Closing the door alone cannot clear damage, missing telemetry or an unverified person inside. A single run holds up to 20 observations.

The four-second impact window and five-second admission and open-door intervals are teaching parameters. They have no field calibration. The same application retains the earlier learned entry-time model and original parcel, smoke and power exercises under **Other drills**.

## Scope of these images

[Door](door-dark.png) and [window](window-light.png) are static design illustrations rendered from the components at 1366 pixels with example visitor positions. The 390-pixel captures show the narrow Windows web layout. The phone control appears muted in the standalone previews because no desktop connection is attached. No actual Android connection, camera, response time or delivery is represented. The new release has not been runtime-tested.
