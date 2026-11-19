---
name: evaluate
description: Fit score for a job link, a chair review for an application folder, or (no argument) the search-wide report and status.
argument-hint: "<job link> | <applications/jobs/<id>> | (blank for report + status)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Target: `$ARGUMENTS`

Start: `git pull --rebase`. Apply the `TRACKER:` lines the evaluator returns and turn `NEEDS USER:` lines into inbox items (rules 9, 14).

- **Job link** → find or add its tracker row, then `evaluator` `fit <id>` (`model: "opus", effort: "medium"`). Show score, grade and the one-line reason.
- **Application folder with `answers.md`** → `evaluator` `chair <id>` (`model: "opus", effort: "medium"`), saved to `review.md`. Show verdict, score, hard fails and the 3 edits.
- **Blank** → `evaluator` `report` (`model: "opus", effort: "medium"`), then from `python scripts/tracker.py` (Grep the tracker for anything it doesn't show): counts, submissions, A/B jobs closing within 14 days and not applied, `waiting` jobs with their open inbox items, and drafts whose verdict isn't `submit`.

End: commit and push per rule 20 (`evaluate: <summary>`), then "Mode done."
