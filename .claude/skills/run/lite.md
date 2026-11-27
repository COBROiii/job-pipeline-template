# Lite mode (`/run lite <links>`)
For B-band jobs. **Paused for new jobs (rule 11):** only for B jobs already past `found`, or when the user names a job. Argument `lite` followed by links (optionally pasted questions). You open URLs only (rule 10); every other Chrome step goes through form-reader or form-filler.

For each link:
0. **Local files first.** Rule-17 check. Reuse `posting.md`, `questions.md` (`Status: COMPLETE`) or `answers.md` if they exist and say which steps you skip. A PARTIAL or BLOCKED `questions.md` → inbox item (rule 14), next link.
1. **Fit.** Read the ad once (WebFetch), save it to `applications/jobs/<id>/posting.md`, add or find the tracker row. Run the draft skill's "Still open?" check; closed → skip, next link. Score fit with the evaluator's fit table and write `<score> <grade>` in the tracker. Under 60 or ineligible → the draft skill's step-1 warning as a `fit-call` item. 75+: suggest `/apply` instead.
2. **Questions.** Use pasted questions if given; else form-reader (haiku). Blocked → inbox item (rule 14), next link.
3. **CV.** Per `cv/SWAPS.md`. No swap suggestions unless the fit line names a gap a swap would close.
4. **Answers.** answer-optimiser (sonnet high), told: "lite: take the closest `**[<type>]**` answers in `answer-bank/past-answers.md` and change only what this company and role need (name, one employer detail, word limit); no cover letter unless mandatory; mark a question with no good match `[NO MATCH]`." A `[NO MATCH]` → offer to switch this job to `/apply`.
5. **Check.** `python scripts/check_answers.py <id>`, then evaluator `final` (sonnet medium) with its output. No chair.
6. **Fill and submit:** `/apply` steps 6–8 (`.claude/skills/apply/SKILL.md`).

End: commit and push per rule 20 (`run lite: <summary>`), then "Mode done."
