# Relay Home | One continuing task

Only one agent works at a time. Every new model inherits the same unfinished project. Do not delegate, spawn additional agents, create competing implementations, assign roles or introduce a coordination service. Use the current working folder and existing branch. This file describes how to work. MASTER.md defines the product and 24-day schedule. HANDOFF.md is the only changing progress record.

## At the beginning of every session

1. Read HANDOFF.md first, then the relevant requirements in MASTER.md. On first setup read the full master. Follow the user's latest explicit corrections and preserve earlier agreed decisions.
2. Inspect the files listed in the handoff, existing build scripts and any unfinished changes. If Git is available, inspect git status --short, git diff, git diff --cached and the most recent commit if one exists. Check untracked work too. Do not reset, clean, stash, replace or discard existing work. Do not assume the last session committed anything.
3. Run the last relevant quick check if possible. If a session ended abruptly, actual files may be ahead of the notes. Reconcile them, record what survived and verify before repeating work. If the wrong folder or an old copy appears to be open, locate the latest available project before creating a replacement.
4. Resume the exact unfinished step. If already complete, advance to the earliest unmet acceptance check. Do not restart the project, repeat setup unnecessarily, redesign approved UI or change the stack because the model changed. Do not stop after summarizing. Implement and test.

## While working

Keep a single current task. Before a major edit or long command, update HANDOFF.md with its purpose, paths and expected result. Update again after each meaningful change or test, at least every 15 minutes of active work, and before yielding or reaching a usage limit when possible. Use small recoverable increments. A sudden cutoff can prevent a final write, so do not rely on an end-of-session summary.

Keep the current snapshot at the top. Include exact commands, the working directory, what passed or failed, the first useful error, any outstanding process or migration, the next file and function, and a precise completion check. Retain a short dated history. Never store credentials or tokens. Preserve user decisions, reasons for changes and unresolved blockers. Mark a day verified only after its exit check runs. Advance immediately when possible. The schedule sets deadlines, never waiting periods.

## Before a model switch

Save all project changes and HANDOFF.md in this folder. Leave one concrete next action in the snapshot. If the user requests a handoff, stop after saving and report what was verified and what remains. An agent in a different workspace needs the actual updated source tree and handoff. Chat history alone is insufficient. Never promise automatic switching, continuous background execution or perfect recovery of unsaved changes.
