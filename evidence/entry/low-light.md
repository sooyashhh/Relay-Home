# Low light and residential readiness

## Fixed protocol before inference

Use [PersonPath22](https://amazon-science.github.io/tracking-dataset/personpath22.html), Amazon Science and collaborators, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), solely for local noncommercial research. No training, identity matching, redistribution of frames or annotation uploads. All four recordings are unused by this project's models and studies before this freeze. Selected from preview images and metadata without inspecting predictions. Publisher train split 157 and 195 are lit city streets at night and 196 is a dusk or low-light square. Publisher test split 222 is a dim monochrome passage. Street scenes may share a district with earlier studies. Model pretraining overlap is unknown. None is residential verification.

Run python scripts/personpath.py --low-light --fetch once, then omit --fetch. Use all 171 + 107 + 60 + 70 annotated grid frames. Keep the 5 Hz aligned input, foot plane, association and IoU rules of [the earlier study](night-tracks.md). Report separate night totals plus per-recording counts, errors, small and overlapping subjects, right and wrong adjacent links and line crossings. Never claim a measured timing improvement implies a detection improvement.

One bounded display experiment only. The optional RTX path already computes Nano and M. Give a current weak M box a second source of support when it is spatially consistent with a current strong Nano observation that has two recent strong predecessors. Require one-to-one unambiguous assignment, suppress proximity duplicates, and never remove or reorder a baseline observation. Do not promote additional marks to alarms or counts. No extra inference passes. Require more correct night matches, no more than one percentage point precision loss, no lost original boxes or links, and no extra wrong links on the two night scenes combined. Report dim and dusk controls even if worse. Keep earlier 200 timelines unchanged. No parameter selection after evaluation. If unsuccessful, retain the current production rule.

## Results at 36184ac

On 6,125 night labels the additional M markers gave 2,398 matched observations, 468 extras and 3,727 misses. Precision went from 83.61% to 83.67% and recall from 38.99% to 39.15%. Correct adjacent links went from 2,027 to 2,031, wrong links stayed at 85. Small matches 1,035 → 1,036 of 3,288 and overlap 1,515 → 1,518 of 4,003. The dusk view gained one match. The passage had no change. Differences are small and frame observations repeat the same people. Retain only as an uncertain display marker. Do not use for alarms, identities or headcount. Particularly poor baseline precision on 157 and low recall on 196 remain concerns.

### Frame observations

| Scene | Backend | Display | TP | FP | FN | Precision | Recall | Small hits | Wrong links |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| pp157 | nano | deployed | 1321 | 112 | 2630 | 92.18% | 33.43% | 337 | 69 |
| pp157 | m | deployed | 1403 | 437 | 2548 | 76.25% | 35.51% | 515 | 43 |
| pp157 | m | second | 1412 | 437 | 2539 | 76.37% | 35.74% | 515 | 43 |
| pp195 | nano | deployed | 743 | 59 | 1431 | 92.64% | 34.18% | 321 | 28 |
| pp195 | m | deployed | 985 | 31 | 1189 | 96.95% | 45.31% | 520 | 42 |
| pp195 | m | second | 986 | 31 | 1188 | 96.95% | 45.35% | 521 | 42 |
| pp196 | nano | deployed | 138 | 110 | 1262 | 55.65% | 9.86% | 133 | 0 |
| pp196 | m | deployed | 299 | 129 | 1101 | 69.86% | 21.36% | 239 | 6 |
| pp196 | m | second | 300 | 129 | 1100 | 69.93% | 21.43% | 240 | 6 |
| pp222 | nano | deployed | 633 | 35 | 1340 | 94.76% | 32.08% | 172 | 8 |
| pp222 | m | deployed | 792 | 29 | 1181 | 96.47% | 40.14% | 284 | 6 |
| pp222 | m | second | 792 | 29 | 1181 | 96.47% | 40.14% | 284 | 6 |

### Deployed crossing rules

| Scene | Direction | Backend | TP | FP | FN | Precision | Recall |
|---|---|---|---:|---:|---:|---:|---:|
| pp157 | left | nano | 7 | 3 | 6 | 70.00% | 53.85% |
| pp157 | right | nano | 2 | 3 | 2 | 40.00% | 50.00% |
| pp157 | left | m | 7 | 4 | 6 | 63.64% | 53.85% |
| pp157 | right | m | 3 | 6 | 1 | 33.33% | 75.00% |
| pp195 | left | nano | 1 | 1 | 2 | 50.00% | 33.33% |
| pp195 | right | nano | 0 | 2 | 0 | 0.00% | — |
| pp195 | left | m | 0 | 1 | 3 | 0.00% | 0.00% |
| pp195 | right | m | 0 | 0 | 0 | — | — |
| pp196 | left | nano | 0 | 0 | 0 | — | — |
| pp196 | right | nano | 0 | 0 | 0 | — | — |
| pp196 | left | m | 0 | 0 | 0 | — | — |
| pp196 | right | m | 0 | 0 | 0 | — | — |
| pp222 | left | nano | 0 | 2 | 0 | 0.00% | — |
| pp222 | right | nano | 0 | 0 | 0 | — | — |
| pp222 | left | m | 0 | 3 | 0 | 0.00% | — |
| pp222 | right | m | 0 | 2 | 0 | 0.00% | — |

An undefined rate has a zero denominator. The display experiment leaves both crossing paths unchanged. Use tsx scripts/night-study.ts 0 --low-light with the pinned CPU and GPU models and verified adapter 0, or use --score instead of 0 to load the existing local cache. Follow with tsx scripts/low-light.ts and python scripts/low-light-audit.py. The audit compares both CSVs to the archive. All these recordings are now regression data only.
