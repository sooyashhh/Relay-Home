# Smart Home Security and Emergency Alert System

## Opening answer for the viva

“We built the part of a monitoring system that turns readings into decisions and sends alerts to a dashboard and an Android app. We simulate the home so you can change a single observation, reproduce a fault and check exactly why the software reacted. The detector, database, network and clients run on the laptop and emulator. The sensors and family contacts are virtual.”

## Start with a live challenge

Open [Start-Demo.cmd](../../Start-Demo.cmd) after [setup](../../README.md#give-the-examiner-control). Place the resident dashboard on the projector and the examiner controls on the laptop. Keep the resident window visible. Have the examiner choose a point on the plan.

**“You have the controls. Can you make the kitchen warning appear by changing just one number?”**

1. Tap **Smoke** and **Start demo**. At observation 8 the smoke index reaches 45 and the apartment waits. Let the examiner send **44**. One high reading alone leaves the resident without a warning.
2. Once the run ends, press **Try another choice**. This time send **45**. Two consecutive high readings now generate a warning at observation 9. The scene pauses two readings later. Point to the chosen reading, the current value and the incident ID. The latest reading can already be lower.
3. Compare render acknowledgements from the connected resident screens. Each time measures a round trip to a client. Family inbox and call states are simulated. Select **Watch recovery**, then **Return to routine**. A missing reading also breaks the high-reading sequence.

Let the examiner try a second challenge without coaching.

| Choose | Ask | What changes |
| --- | --- | --- |
| Entry | “Can you stop the warning by returning the item?” | At observation 11 the shelf has been empty for two readings after entry. Returning the item breaks the sequence. Leaving it absent triggers the possible unauthorized entry warning. |
| Power | “If both cases lose power, what distinguishes them?” | At observation 5 choose the virtual fault signal for the next reading. Both cases reach zero volts. Only the fault signal creates the short-circuit indication. |

These choices alter inputs to the running detector. They are demonstration runs, separate from the published experiment. To finish immediately, use **End drill**. Select **All trials** to continue with the preset comparisons below.

### Evidence from one rehearsal

Compare the [examiner view](../../evidence/hands-on/examiner.png), [resident dashboard](../../evidence/hands-on/resident.png), [Android emulator](../../evidence/hands-on/android-smoke.png) and [render receipts](../../evidence/hands-on/receipt.json). The same incident begins with `053be79b` on all three screens. Each new drill gets its own ID and timings.

## Give the examiner a choice

Prepare the [dashboard, Android app and examiner portal](../../README.md#demonstration-package). Keep the examiner’s window private. Use seed 24. Invite faculty to choose one trial in each row. Have the audience predict the result from the readings before revealing the trial.

| Question | Choices in the portal | What the audience can check |
|---|---|---|
| Does entering late prove a break-in? | Return at a familiar hour or Return at an unusual hour | Compare the 28-day history at observation 7. A rare return can prompt a review. It cannot establish theft. |
| When does a security warning appear? | Routine item movement or Possible unauthorized entry | Both show a crossing, a rise in occupancy and a missing shelf item. At observation 12, check whether the item has returned. Three consecutive absent readings after the crossing produce one warning. |
| Will a kitchen change cause an unnecessary alarm? | Ordinary cooking or Kitchen smoke | Watch the synthetic index. At observation 8, one high reading is insufficient. At 9, a second consecutive high reading triggers one smoke warning. Compare the incident ID on both screens. |
| Does every outage mean a short circuit? | Scheduled interruption or Short-circuit drill | Both show 0 V. Only the drill supplies the separate virtual panel fault indication. This is a logic test, with no physical protection equipment. |

For a short demonstration, use the security and kitchen rows. Pause when the warning appears. Read the evidence and compare IDs. Resume and open **Event timeline**. Step back across the decision and then forward. The same saved incident should reappear silently. Reveal the private choice after the run ends.

## Let faculty change a reading

Use a second PowerShell window in the installed project folder. This independent test runs offline. It never sends a command to the live session. The examiner can substitute any whole synthetic smoke index from 0 to 999 or the word `missing`. That range is a test input limit with no physical calibration.

```powershell
npm.cmd --offline run demo:proof -- 44
npm.cmd --offline run demo:proof -- 45
npm.cmd --offline run demo:proof -- missing
```

Keep observation 8 at 45. Change only observation 9. A value of 44 breaks the sequence. A value of 45 meets the threshold twice. A missing reading leaves the evidence incomplete. Each comparison stops at the observation being tested. Later samples could still trigger a warning.

The same command compares two more pairs. It changes only the shelf sensor at observation 12 or the fault signal at observation 6. [The test code](../../scripts/alert-checks.ts) passes readings to the [production incident detector](../../apps/server/src/hazards.ts) one at a time. The detector has no access to the future samples or the private trial name. [Tests](../../tests/alert-proof.test.ts) check that the rest of each pair is identical.

## Show that delivery actually happened

The last part of the command audits a **previously recorded** smoke drill. New test inputs generate no delivery records. Open [both receipts](../../evidence/rehearsal20/reconnect.json), [the saved observations](../../evidence/rehearsal20/replay.json) and [the sync result](../../evidence/rehearsal20/sync.json) together. Match the run and incident IDs. Android caught up from observation 9 to 12. One record for that run remained after two receiver restarts.

For the security drill, search [the delivery CSV](../../evidence/delivery.csv) for `entry-item-loss`. Both render receipts identify incident `3587a523-bf1e-445b-ac16-9e8f3d2d9332` at observation 12. A render receipt means the client reported rendering the alert. It cannot tell us whether somebody heard it or responded.

## Explain what the tests establish

- The household model classified 92.2% of 539 eligible synthetic returns correctly. The clock rule classified 58.3% correctly. Of 576 test trials, 37 lacked sufficient observations. These figures describe entry timing only. Explicit rules handle emergency drills.
- The smoke change began at observation 6 and the decision occurred at 9, three simulated seconds later. In the separate 11-pair delivery study, both foreground clients returned all 11 receipts. The Android emulator’s median round trip was 82.7 ms. The dashboard’s was 19.0 ms. The slowest dashboard receipt took 1,297.4 ms.
- Physical validation would need real sensors, placement and calibration checks, power and network failure tests, physical phone testing and a verified human response process. The project makes no claim about real-world detection accuracy or emergency dispatch.

See the [acceptance record](acceptance.md) for the original test conditions and limitations.
