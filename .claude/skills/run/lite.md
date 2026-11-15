# Lite mode (`/run lite <links>`)
For mass-apply or B-band jobs. Argument `lite` followed by links (optionally pasted questions). Skips review; uses the closest tagged answer-bank answers with light edits. Do these yourself, with `form-filler` only for Chrome steps, and don't read other applications.

For each link:
0. **Check local files first.** If `applications/jobs/<id>/` already has `posting.md`, `questions.md` (`Status: COMPLETE`) or `answers.md`, reuse them and skip those steps; say which. A PARTIAL or BLOCKED `questions.md`: add an inbox item, set status `waiting`, and move to the next link (CLAUDE.md rule 14); once they answers, read only the unread steps.
1. **Fit, one line.** Read the ad once (WebFetch), save it to `applications/jobs/<id>/posting.md`, add/find the tracker row. Check it is still open (`.claude/skills/draft/SKILL.md` step 1, "Still open?"); if closed, skip it and move on. Score fit with the evaluator's fit table in your head and write `<score> <grade>` in the tracker. Under 60/100 (or any hard ineligibility): give the heavy warning from `.claude/skills/draft/SKILL.md` step 1 as a `fit-call` inbox item; never skip it for them. 75+ is worth suggesting `/apply` instead.
2. **Questions.** Use pasted questions if given. Otherwise read the form once as text (`get_page_text`, no screenshots). Login wall or CAPTCHA: add an inbox item, set status `waiting`, and move to the next link (rule 14). Save to `questions.md`.
3. **CV.** Technical for electronics/patent/building-services, Other for consulting (`cv/SWAPS.md`). No swap suggestions unless the fit line names a gap a swap would close.
4. **Answers.** For each question, Grep `answer-bank/past-answers.md` for the matching `**[<type>]**` tag (and `answer-bank/stories.md` for the story). Take the closest answer and change only what this company/role needs: company name, one specific employer detail, word limit. Read `answer-bank/facts.md` once to check nothing is stale. Save to `answers.md`.
   - If a question has no good match, mark it `[NO MATCH]` and offer to switch this job to `/apply`.
5. **Quick check.** Run the checklist from the evaluator's quick mode yourself (keywords, limits, company name, one example per answer, nothing they can't defend) and fix what fails.
6. Show the user the drafts and the checklist, take their edits, then do `/apply` steps 6–8 (`.claude/skills/apply/SKILL.md`): final answers yes → fill in Chrome → stop before Submit → their yes → tracker, applied.xlsx and answer bank.

End: commit and push (`run lite: <summary>`), then "Mode done." (see CLAUDE.md rule 10 on /clear)
