---
name: upgrade
description: Work through the "new" ideas in inbox/upgrade-inbox.md: check each against the current setup, classify it, propose exact diffs for the worthwhile ones, apply only what the user approves.
disable-model-invocation: true
model: sonnet
effort: medium
---

Follow `CLAUDE.md`. Run `git pull --rebase` first; on conflict stop and tell the user.

**Budget:** one `/upgrade` a week, at most 2 adoptions per run, and each adoption names what it removes (a rule, file or step), so the pipeline never grows. Pipeline mistakes noted in the upgrade inbox count as items.

1. Read `inbox/upgrade-inbox.md`. Pick the `[new]` items. None → say "No new upgrade ideas." and stop. If the last `upgrade:` commit is under 7 days old, say so and stop unless the user insists.
2. For each one, check the current setup (`.claude/skills/`, `.claude/agents/`, `.claude/hooks/`, `.claude/settings.json`, `CLAUDE.md`, `config/`, templates) with Grep, not whole-file reads. If an item names a source repo or page, read it for ideas only; never copy its job sources or code wholesale. Classify:
   - **already have**: name where it lives.
   - **worth adding**: show the exact proposed diff (files, before/after).
   - **skip**: one-line reason.
   Give a one-line reason for every item. A multi-part item (a, b, c…) is classified part by part.
3. **Apply nothing until the user approves each one.** Ask per item ("Apply <item>? yes / no"); one yes never covers another. Propose at most 2; an existing rule that covers an idea gets merged into, never a new rule.
4. Update each item's status in `inbox/upgrade-inbox.md`: `adopted`, `already have` (where), or `rejected` (with the reason). Leave unapproved "worth adding" items as `new`. Keep rejected items so they are never re-proposed.

## Hard rules (a proposal that breaks one is rejected, not shown)
- Never weaken the guardrails: the submit-guard hook; LinkedIn read-only per CLAUDE.md rule 3 (search and read allowed; never Easy Apply, Apply, Save, Follow, Connect or Message); never typing passwords or creating accounts; nothing submitted without the user's OK (rule 1).
- Never route their data (CV, profile, answers) through third-party model proxies or relays.
- Any new subagent uses Sonnet or above. Don't change the Model routing table in CLAUDE.md.
- Changes to shared mechanics (skills, agents, hooks, CLAUDE.md) are yours to change; `inbox/upgrade-inbox.md` is personal and never copied.

End: commit and push (`upgrade: <summary>`), then "Mode done." (see CLAUDE.md rule 10 on /clear)
