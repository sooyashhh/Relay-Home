# Relay Home · Three-minute viva rehearsal

The times below are speaking targets. Keep the examiner window private until the reveal. All people, sensors, contacts and calls are fictional.

## Before starting the clock

Use the [Windows setup](../../README.md#run-on-windows). Open the resident dashboard, the separate examiner portal and the bundled Android app. Pair each screen with its own code. On the examiner page confirm both residents appear and set seed 24. Leave sound off for a silent presentation or enable it locally with permission. Keep the examiner screen off the projector.

For a live outage demonstration, prepare an isolated Wi-Fi network whose internet uplink can be removed independently. Confirm both residents reach the local laptop over that network first. Without this setup, show the [recorded virtual LAN test](../../evidence/offline/reconnect.json) and identify it as earlier evidence. Stopping the laptop would interrupt the local session.

## 0:00–0:25 · Give the choice to faculty

“Does learning the routine of this particular household help distinguish an unusual return from an ordinary one? Please choose either return trial privately, then press Start. Both resident screens receive the same observations. The run ID lets us check that we are watching the same experiment.”

Point out the shared ID. Keep the resident view on Living & dining as the door opens.

## 0:25–1:00 · Inspect the decision

“At observation six the door opened. At seven the entry became observable. The clock rule compares the hour with a fixed night interval. The model also sees how often entries happened at that hour on the previous 28 days.”

Read the count that appears. With seed 24, the familiar hour is 18:00 on 19 days. The unusual hour is 02:00 on zero days. A review is a prompt to check context. It cannot establish theft. Ask faculty to choose **Reveal** after the run ends. Compare the answer key and each detector’s output. Move the cursor back to observation six, forward to seven and then **Return to live**.

## 1:00–1:35 · Explain a mistake

Open **Engineering** and choose **Household model · False alerts**. Pick a trial and show its recorded label, earlier entry count and readings.

“This ordinary exception was flagged. The synthetic test households were separate from training. We counted one decision per eligible trial and reported missing observations separately. Removing the two routine features made the selected cutoff flag every eligible trial.”

Choose **Close engineering**. If prepared for a live outage, remove the internet uplink while retaining Wi-Fi and the laptop service.

## 1:35–2:15 · Observe a kitchen drill

Ask faculty to select **Kitchen smoke** and press **Start**. After the warning appears, press **Pause**. Compare the two incident IDs and read the two smoke index values. Point out the fictional inbox and simulated call.

“An explicit rule grouped two elevated readings into one incident. The simulation clock measures detection delay. We measure delivery separately, from server dispatch until the client returns a render acknowledgement.”

If using prior evidence, show the [reconnection record](../../evidence/offline/reconnect.json) and distinguish it from the current live run.

## 2:15–3:00 · Check the electrical model and replay

On the examiner page choose **Show calculation** and observation 1. Show **Power flow** on the resident screen.

“At 230 volts RMS, five amperes and unity power factor, active power is 1,150 watts. The moving paths indicate relative simulated load. Loss of supply gives zero power. A missing voltage reading leaves the calculation unknown.”

Resume and let the drill finish. Open **Event timeline**. Move from the first elevated reading to the alert. Show the same incident ID in silent replay. Restore the demonstration uplink if used.

“These results describe controlled synthetic households and software response on the tested laptop. Real sensors, physical phones and real household behaviour need separate validation.”
