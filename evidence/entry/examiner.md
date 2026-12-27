# Relay Home • Five-minute examiner walkthrough

**Smart Home Security and Emergency Alert System**

The question for this demonstration is whether an entrance camera can tell a pass-by from an inward crossing and explain when its view fails. Use the [operator guide](session-2.md) to start the local build. The latest executable is `.relay-cache\one-click\Relay Home Session 3.exe`. Keep the older builds for rollback.

## Prepare before the demonstration

Use a test profile with no real contacts. Start the Windows hub and open **Home app & browser access**. Connect the homeowner app with a temporary code on the laptop. If no authorized camera or paired phone is available, keep both disconnected. Never show a pairing code, address or PIN on the projector.

For an equipment-free presentation, prepare two named pieces of evidence on the development laptop. Run `npm.cmd run test:rtsp -- --browser` after [preparing the fixture](hub-camera.md). Keep its terminal output and the images in `.relay-cache/rtsp27`. Separately, run `npm.cmd run test:home` and keep `.relay-cache/pwa/incident.png`. The first test decodes a stationary image over RTSP and uses separate synthetic movement. The second test uses generated inputs. These are recorded checks. The homeowner Lab controls below are interactive and isolated.

## Run the walkthrough

| Time | What to do | What to explain |
| --- | --- | --- |
| 0:00–0:40 | Open **Home**. Point to the hub state and camera status. Show **Hub** and laptop supply. | The Windows process owns the authorized RTSP watch. The browser can close. Laptop AC status describes only the charger. |
| 0:40–1:35 | Show the RTSP preview and gate. Ask the examiner which direction crosses into the shaded area. Show the recorded replay result. | The same decoded stream feeds the preview and CPU detector. The foot marker must establish an outside track and remain inside. A synthetic pass-by stays quiet. One synthetic entry produces one incident. |
| 1:35–2:25 | Open the captured incident detail. Read the direction, person confidence and delivery state. If working on a separately authorized test watch, review its real Activity detail and choose **Acknowledge**. | Acknowledgement records review. It leaves the watch armed. A device receipt, a provider accepting a message and somebody reading it are different events. A locked phone was not tested. Do not press SOS. |
| 2:25–3:00 | Point out the stationary hold and recovery lines in the RTSP test log. | A camera loss is a separate fault. An unchanged image alone proves neither intrusion nor failure. Reconnection leaves a prior intrusion in history. |
| 3:00–4:20 | Open **Lab**. Read the default 230 V, 5 A and 60° lag. Set load to 14 A, step 100 ms once and restore normal load. Run **Run entry & overload drill**. Ask the examiner to restore normal load, then reset the breaker. | A short transient stays below the 300 ms trip delay. Sustained overcurrent latches the virtual breaker. The simultaneous entry is labelled replay. No alert goes out and no hardware switches. |
| 4:20–5:00 | Show the [comparison table](session-3-results.md) and the two-person failure example. | Of 50 staged entries, 33 triggered. Ten of 70 negatives triggered. All ten false alarms linked two different people into a single track. Real footage and an independent evaluation set are required before deployment. |

## Architecture

```text
Authorized RTSP channel             Laptop OS power status
          |                                      |
   One FFmpeg decoder                       3 s debounce
          |                                      |
          +-- preview ------------------+        |
          |                             |        |
     ONNX CPU person model              |        |
          |                             |        |
   Foot points and tracking             |        |
          |                             |        |
   Gate and watch controller            |        |
          |                             |        |
          +-- MongoDB events -----------+--------+-- homeowner API
          |      and receipts                                |
          +-- local alarm                             loopback or HTTPS
          +-- paired Android TLS                             |
          +-- optional ntfy route                       shared PWA

   Offline electrical lab and synthetic replay stay outside dispatch.
```

## Control logic

```text
PIN arm -> armed -> confirmed inward track -> alarm -> acknowledge
            |                                  |           |
            |                            incident persists |
            +----------- explicit PIN disarm <-------------+

Visibility lost -> fault or linked warning -> fresh samples -> recovery
Power change    -> debounce -> laptop power history
Lab overload    -> timed threshold -> latched trip -> safe input + reset
```

Feed health is independent of the alarm state. A camera recovery cannot acknowledge an incident. A possible family match cannot clear an alarm. Startup after a Windows restart leaves the camera off. The owner must reconnect and arm the source.

## Viva prompts

1. **Why can the person score be high during a false alarm?** The detector estimates that a person is present. Association and crossing direction are later decisions. Adjacent people can share a mistaken track.
2. **Why use RMS and mean instantaneous power?** RMS gives the equivalent heating magnitude. Averaging voltage times current accounts for their relative phase. At the reference settings, apparent power is 1,150 VA and real power is 575 W. At zero load the power factor is undefined.
3. **What does losing Wi-Fi do?** Hub-owned RTSP continues if its source remains reachable. The browser disables stale commands. An unreachable camera can separately cause a feed fault. No safety command is queued for reconnection.
4. **Which pieces did the project implement?** The team integrated camera ownership, the gate editor, tracking and timing rules, observation linkage, retries, access controls and sampled protection logic. FFmpeg decodes the stream and ONNX Runtime runs upstream detection weights. See [third-party notices](../../THIRD_PARTY_NOTICES.md).
5. **Why is the comparison insufficient for deployment?** It controls inputs after detection, varies twelve scripted scenes and uses an artificial case mix. It has no independent moving video, phone delivery latency or overnight validation.
6. **What would you test next?** Hold camera placement fixed. Label separate approach and two-person sequences. Count overlooked entries, unwanted alarms and tracker changes. Measure capture to phone receipt independently of human reaction time.

## Exit

Restore the lab load and reset. Disarm any authorized test watch with its own PIN. Disconnect the test browser, then exit via the tray if required. Keep real watches and contacts out of the rehearsal.
