# Relay Home | Examiner materials, 29 December 2026

Start with the [ten-minute guide](../report/examiner-10-min.md). Open `Open-Exam-Lab.cmd` on the prepared Windows laptop. Select the source before speaking. The isolated lab has no household monitoring or dispatch route.

| Material | Use during the review |
|---|---|
| Engineering report • [PDF](Engineering-report.pdf) · [Word](Engineering-report.docx) | Explain the decision path, sensor limitations, electrical calculations, protection timing and CPU tradeoff. |
| Research paper draft • [PDF](Research-paper.pdf) · [Word](Research-paper.docx) | Compare person observations with crossing events. Check false positives and misses before quoting recall. |
| [Experiment data](../../evidence/entry/preview-stress.md) | Reconcile the earlier and current CPU measurements, including the timed-out control. |
| [Night study](../../evidence/entry/low-light.md) | Check the held-out recording selection, denominators, licence and uncertainty. |

## Examiner route and supporting evidence

- Follow the [timed guide and signal diagram](../report/examiner-10-min.md). In Results → Alert, change the final reading and check that both device receipts disappear. Restore 56 to return to the archived drill.
- The [interactive run log](../../evidence/entry/exam-rehearsal-interactive.json) records the ten automated cue deadlines. The [viva prompts](../report/examiner-10-min.md#viva-prompts) cover the underlying reasoning.
- Print or privately copy the [blank residential worksheet](residential-evaluation.md) before a household study. Keep the filled form and all private results outside the repository.
- Show the [isolated GPU run](../../evidence/entry/preview-endurance.md) and [rejected concurrent observations](../../evidence/entry/preview-interruptions.md) alongside the CPU comparison. Inference timing, uninterrupted monitoring and detection accuracy are different measurements.

## Evidence boundaries

The hardware and footage checks remain separate. Timed automation checks the controls and archived test receipts. A presenter still needs to rehearse on the examination-room display. The residential study needs an authorized recording and independent labels fixed before predictions. Keep personal video, observations, evidence and credentials local.

## Reproduction

Use the repository root. The authoring script `python scripts/academic-docs.py` needs python-docx and DOC_SKILL_DIR pointing to the document toolkit with its note insertion and audit scripts. It reads the archived tables and creates new working copies under `.relay-cache/academic29`. Export the final DOCX files with Word, check the nine footnotes, all source links and the six rendered pages. Preserve earlier editions.

The prepared developer checkout also supports `npm.cmd run test:rehearsal` for a quick traversal and `npm.cmd run test:rehearsal -- --timed` for the full ten-minute schedule. Build first. Use the pinned PP63 research clip, bundled decoder, CPU model and Chrome. Preparation time is outside the ten minutes. The tool validates the recording hash, generates its own local analysis and checks for unexpected requests. It cannot send a live incident.

## Local PowerPoint

Open `Relay-Home-viva.pptx` in this folder on the prepared laptop. The file contains the illustrative apartment and isolated replay screenshots. It stays off GitHub. Slide notes list the source and a question or demonstration cue. Use the [run sheet](../report/examiner-10-min.md) for the clock.

Run `python scripts/academic-audit.py` from the root for the published tables and cue times. Add `--viva` to check the four editable PowerPoint tables and all nine notes locally. The audit uses only the Python standard library.

For a new local edition, build and run test:home and test:exam first. Verify that incident.png, trip.png and visitor.png came from those isolated fixtures. In the existing authoring runtime set SKILL_DIR to the presentation toolkit root and RUNTIME_PYTHON to the bundled interpreter. Copy scripts/academic-slides.mjs into .relay-cache/defence-slides with access to the bundled @oai/artifact-tool. Execute the copy with the bundled Node from the repository root. Inspect the timestamped file in .relay-cache/defence-output and all nine renders before presenting. Keep successive exports separate.

## Academic release candidate

See [installation and recovery](INSTALL.md) and the [question bank with worked answers](VIVA.md). On the extracted candidate, double-click Open-Exam-Lab.cmd. Start the live Windows hub separately only when needed. Keep the deck, recordings and ZIP local. The [controlled concurrent workload](../../evidence/entry/concurrent-rc.md) supplements the earlier isolated and interrupted tests. Reproduction commands on this page refer to the developer checkout.
