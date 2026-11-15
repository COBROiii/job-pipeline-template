---
name: evaluate
description: Fit score for a job link, a chair review for an application folder, or (no argument) the search-wide report and status.
argument-hint: "<job link> | <applications/jobs/<id>> | (blank for report + status)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Target: `$ARGUMENTS`

Follow the rules in `CLAUDE.md`. Run `git pull --rebase` first. Agents never edit the tracker (CLAUDE.md rule 9): apply each `TRACKER: <id> | <Column>=<value> | Notes+=<text>` line they return to that row yourself, and turn each `NEEDS USER:` line into an inbox item (rule 14).

- **Job link** → find or add its tracker row, then `evaluator` mode `fit` for that ID. Show score, grade and the one-line reason.
- **Application folder with `answers.md`** → `evaluator` `chair <id>`, saved to `review.md` (add `panel` for the three lenses first; default only for shortlisted A-band). Show verdict, score, hard fails and the 3 edits.
- **Blank** → `evaluator` mode `report`, then from the tracker: counts per status, applications submitted, A/B jobs closing within 14 days that aren't applied, `waiting` jobs with their open items in `inbox/waiting-on-user.md`, and drafts whose verdict isn't `submit`.

End: commit and push (`evaluate: <summary>`), then "Mode done." (see CLAUDE.md rule 10 on /clear)
