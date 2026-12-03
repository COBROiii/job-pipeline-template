---
name: evaluate
description: Fit score for job links, a chair review for an application folder, or (no argument) the search-wide stats and status.
argument-hint: "<job link> [...] | <applications/jobs/<id>> | (blank for stats + status)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Target: `$ARGUMENTS`

Start: `git pull --rebase`. Apply the `TRACKER:` lines the evaluator returns and turn `NEEDS USER:` lines into inbox items (rules 9, 14).

- **Job links** → find or add each tracker row, then one `evaluator` launch `fit <ids>` (`model: "sonnet", effort: "medium"`). Show score, grade and the one-line reason; skipped rows move to the archive.
- **Application folder with `answers.md`** → `python scripts/check_answers.py <id>`, then `evaluator` `chair <id>` (`model: "opus", effort: "medium"`) with that output pasted, saved to `review.md`. Show the hard fails and the 3 edits; then follow `.claude/skills/draft/SKILL.md` steps 5.3–5.4 (no hard fails: apply the edits yourself; any: one answer-writer revision; then always `check_answers.py` and `final`).
- **Blank** → `python scripts/tracker.py` and `python scripts/tracker.py stats` (replies by source, by role type and, for older reviews, by chair verdict; no agent). Show counts, A jobs closing within 14 days and not applied, `waiting` jobs with their open inbox items, drafts whose `review.md` lists hard fails not yet fixed, and one line on what the stats suggest for `config/criteria.md` or `config/sources.md`.

End: commit and push per rule 20 (`evaluate: <summary>`), then "Mode done."
