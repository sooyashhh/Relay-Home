# Tracking through short confidence drops

## Protocol frozen before inference

Use three previously unmeasured test videos from [PersonPath22](https://amazon-science.github.io/tracking-dataset/personpath22.html) by Amazon Science and collaborators under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Noncommercial research only. Derived measurements use the same terms. No identification, biometrics, learning, supplied detector output or redistribution of images or source labels. Only these full recordings enter this evaluation. Select on scene preview and annotation availability, without detector results. Use 169 (fixed night pavement), 170 (fixed night crossing with vehicles obstructing people) and 173 (approaching groups in daylight). Other screening images including a sunset candidate do not enter the test. Night views may be in the same district as 163. These are different recordings and angles, with no claim of independent cities, residential validation or exclusion from model pretraining.

Use python scripts/personpath.py --tracks --fetch once and omit --fetch for offline verification. Use all 199 + 183 + 95 publisher-grid samples. Same 5 Hz indices, 416×234 scaling, padding, Nano CPU and optional M DirectML as [the prior study](personpath.md). Run no new detector passes in the live app.

A weak observation by itself must never create a track, trigger an alarm or count as confirmed. Test short continuations of established tracks using current non-suppressed proposals with scores from 0.20 up to the existing 0.48 display threshold. Require two prior strong observations, an unambiguous position and size fit, and no more than 600 ms since the last strong observation. Use one-to-one motion assignment, expire state on loss, model or source change and never draw a prediction without current evidence. Keep baseline boxes in order, cap output at twelve and distinguish tentative markers. Directional crossings, family logic and security decisions keep their original inputs.

For each detector compare the existing display threshold with the same track assignment including continuations. Match in descending confidence order at IoU ≥0.5 against visible people using the prior amodal person protocol. Compare extra and missed boxes, overlapping people (reference IoU ≥0.1), small subjects (height ≤48 scaled pixels) and correct same-person links across adjacent labelled frames. A link requires matched boxes with the same reference and temporary tracker number at both times. Report wrong links separately. This is local temporal association, not identity recognition. No adjusting thresholds on the footage.

Require positive aggregate gains in night matches and correct links, positive gains for overlapping people, no loss of baseline boxes and at most two percentage points of aggregate precision loss. Retain every previous matched crossing and forbid additional extras per direction. Compare all 188 earlier deployed timelines exactly (Nano edge, M original), then independently recount both directions on the three new views.

## Measured at 691d70e

Replayed all 477 samples. The source sample matched the annotated index, with a confirmed RTX 4050 process and per-frame DirectML M and CPU Nano checks. See [per-scene counts](night-tracks-counts.csv) and [entry events](night-tracks-events.csv). Results below include tentative displays. The control uses the same one-to-one assignment on strong observations alone.

| Two night clips | Matched | Extra | Missed | Precision | Recall | Correct links | Wrong links |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nano control | 2,113 | 124 | 5,097 | 94.5% | 29.3% | 1,606 | 168 |
| Nano with continuation | 2,283 | 173 | 4,927 | 93.0% | 31.7% | 1,776 | 205 |
| M control | 3,114 | 101 | 4,096 | 96.9% | 43.2% | 2,575 | 174 |
| M with continuation | 3,225 | 113 | 3,985 | 96.6% | 44.7% | 2,694 | 194 |

Across all three scenes Nano gained 194 correct displayed observations and 57 extras. M gained 123 and 16. Aggregate precision moved from 92.7% to 91.5% and from 96.8% to 96.5%. Of 5,714 overlapping labels, Nano matched 1,843 vs 1,727 and M 2,442 vs 2,370. Correct adjacent links ending in an overlap rose from 1,272 to 1,370 and 1,882 to 1,956 respectively. Wrong links overall also rose, 179 to 220 and 196 to 217. These counts use frame annotations. One pedestrian may contribute many observations. There is no persistent personal identity.

**Decision.** Show uncertain continuations separately in camera monitoring. Keep the alarm paths unchanged. On the two night videos Nano matched 26 of 45 crossings with 12 extras and 19 misses. M matched 24 with 8 extras and 21 misses. The day comparison was 13/2/1 and 11/1/3 correct/extra/missed. All 188 earlier directional timelines matched exactly. The change does not improve these intrusion counts. Distant and severely obscured people remain hard to detect. All 50 recordings are now regression data.

Run the pinned inputs step above. Restore the older study caches and verified directional weights per personpath.md. From the repository root on this laptop run the following commands.

```powershell
.\node_modules\.bin\tsx.cmd scripts/night-study.ts 0 --tracks
.\node_modules\.bin\tsx.cmd scripts/motion-score.ts --tracks
.\node_modules\.bin\tsx.cmd scripts/night-tracks.ts
python scripts/night-tracks-audit.py
npm.cmd run test:phone -- --coverage --tracks --personpath
```

The last command uses private loopback HTTPS and the same production camera worker with an unarmed replay and an isolated viewer. One run sampled 57 tentative markers on 169. Viewer timing varies. This tests transport, strong/weak separation and non-disclosure of temporary labels. It does not measure physical devices.

The current --tracks commands compare all 200 crossing timelines and 12 per-view count rows to the committed files. For integration, restore local fixtures and run `npm.cmd run test:rtsp -- --browser --bundled --night` separately from the HTTPS test. It publishes the pinned 169 clip on loopback only, decodes 832×468 H.264 at 12 fps through the production camera, and requires at least 50 unique aligned reads, multiple confirmed people, tentative observations rendered in the PWA, no watch activity during preview and complete teardown. These counts depend on machine load. See TEST_RESULTS.md for the concurrent overload failure. Display hints use only matching analysis and video sequence numbers.

## Directional crossings by view

Both display variants use the same alarm input. A close reference has another crossing in that direction within 1.2 seconds. The close column gives matched references over eligible references. Counts cover this configured gate only. The separate [GPU endurance replay](night-tracks-soak.md) measures operational stability.

| Scene | Direction | Detector | Matched | Extra | Missed | Precision | Recall | Close |
|---|---|---|---:|---:|---:|---:|---:|---:|
| pp169 | left | nano | 2 | 3 | 5 | 40.0% | 28.6% | 1/4 |
| pp169 | right | nano | 3 | 0 | 0 | 100.0% | 100.0% | 2/2 |
| pp169 | left | m | 2 | 2 | 5 | 50.0% | 28.6% | 2/4 |
| pp169 | right | m | 2 | 0 | 1 | 100.0% | 66.7% | 1/2 |
| pp170 | left | nano | 14 | 4 | 9 | 77.8% | 60.9% | 13/21 |
| pp170 | right | nano | 7 | 5 | 5 | 58.3% | 58.3% | 4/8 |
| pp170 | left | m | 14 | 1 | 9 | 93.3% | 60.9% | 14/21 |
| pp170 | right | m | 6 | 5 | 6 | 54.5% | 50.0% | 3/8 |
| pp173 | left | nano | 8 | 0 | 1 | 100.0% | 88.9% | 6/7 |
| pp173 | right | nano | 5 | 2 | 0 | 71.4% | 100.0% | 2/2 |
| pp173 | left | m | 6 | 1 | 3 | 85.7% | 66.7% | 5/7 |
| pp173 | right | m | 5 | 0 | 0 | 100.0% | 100.0% | 2/2 |
