---
name: usage-stop
description: Hard stop at 98% usage. Use whenever a usage-limit warning appears, the user says usage is near or at 98%, or a long run (many jobs, many subagents) is under way. Pause everything, sync to GitHub, report, and stop.
---

# Hard stop at 98% usage

At 98% usage, pause everything and stop . The last 2% is kept for syncing to GitHub.

## When it triggers
Check the meter with `mcp__ccd_session_mgmt__get_usage` (load it with ToolSearch if deferred; no permission needed): before each job, before launching subagents, and every few browser steps above 90%. Stop if the 5-hour or the weekly `percentUsed` is ≥ 98. Also stop on:
- a system message that the limit is close, or reached with a grace allowance;
- The user saying usage is at or near 98%, or telling you to stop for usage;
- a subagent failing with a rate-limit or session-limit error.

## What to do, in order
1. **Stop starting work.** No new subagents, drafts or browser steps; no follow-up messages to running agents.
2. **Never submit anything,** even with a yes pending. Leave forms open and unsubmitted.
3. **Sync:** commit and push per rule 20 (files by name, never `git add -A`), message `session: hard stop at 98% usage (<what was in progress>)`. If the push fails, say so.
4. **Report in a few lines:** what's done, what was in progress (including agents still running, whose edits stay uncommitted) and the next step for each open job.
5. **End the turn.** Don't resume until the user says to continue.

## Staying under it
Work in batches of about 4 jobs; commit and push between batches.
