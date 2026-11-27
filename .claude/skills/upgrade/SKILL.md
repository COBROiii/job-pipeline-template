---
name: upgrade
description: Work through the "new" ideas in inbox/upgrade-inbox.md: check each against the current setup, classify it, propose exact diffs for the worthwhile ones, apply only what the user approves.
disable-model-invocation: true
model: sonnet
effort: medium
---

Start: `git pull --rebase`.

**Budget:** one run a week, at most 2 adoptions per run. Pipeline mistakes in the upgrade inbox count as items.

1. Read `inbox/upgrade-inbox.md` and take the `[new]` items top down in its priority order (Now, Next, Can wait), first moving any that is filed under the wrong heading or at the end. None → "No new upgrade ideas." and stop. If the last `upgrade:` commit is under 7 days old, say so and stop unless the user insists.
2. For each item, check the current setup (`.claude/`, `CLAUDE.md`, `config/`, templates) with Grep, not whole-file reads. A named source repo or page is read for ideas only; never copy its job sources or code wholesale. Classify each item (part by part if it has parts a, b, c…), with a one-line reason, until two are "worth adding", then stop and list the rest by heading, one line each:
   - **already have**: where it lives.
   - **worth adding**: the exact diff (files, before/after).
   - **skip**: why.
3. **Before proposing,** run `python scripts/tracker.py` and quote its "Rules size" line. An adoption that doesn't name what it removes (a rule, file or step, with its path) is not proposed (rule 21). A one-line fix for a pipeline mistake merges into an existing rule (rule 13); never a new rule.
4. **Apply nothing until the user approves each one:** "Apply <item>? yes / no". One yes never covers another. Test each applied change (rule 19).
5. Update each item's status in `inbox/upgrade-inbox.md`: `adopted`, `already have` (where) or `rejected` (reason). Move handled items to Items. Unapproved "worth adding" items stay `new`. Keep rejected items so they are never re-proposed.

## Hard rules (a proposal that breaks one is rejected, not shown)
- Never weaken the guardrails: the submit-guard hook, LinkedIn read-only (rule 3), never typing passwords or creating accounts (rule 2), nothing submitted without your yes (rule 1).
- Never route their data (CV, profile, answers) through third-party model proxies or relays.
- Any new subagent uses Sonnet or above. Don't change the Model routing table in CLAUDE.md.
- `inbox/upgrade-inbox.md` is personal; never copy it into a shared template.

End: commit and push per rule 20 (`upgrade: <summary>`), then "Mode done."
