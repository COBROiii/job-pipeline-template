---
name: apply
description: Full application cycle for roles the user cares about. Draft and review (or pick up an existing draft), take their edits, fill the form in Chrome, and submit only on their explicit yes.
argument-hint: "<job link> [<job link> ...]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links: `$ARGUMENTS`

Follow the rules in `CLAUDE.md`. For each link:

## 1–5. Draft and review
Follow `.claude/skills/draft/SKILL.md` steps 1–5 (it picks up an existing draft instead of starting over). If the saved draft is more than 7 days old, fetch the link once and run that file's "Still open?" check before anything else. For several links, draft them all first, then fill them one at a time. A job prepared by `/run prep` (Notes "ready for review") starts from its existing `answers.md` and `cover-letter.md`; go straight to the review panel.

## 6. The user's edits
Show the drafts (question → answer + word count), the review summary (verdict, 3 edits) and the CV to upload. Apply the user's edits to `answers.md` in their words. If `[CHECK` or `ASK USER` is left, list them, add them to the inbox (status `waiting`) and carry on with the next link while they answers. If the answers scored under 80 (verdict not `submit`), say so plainly: every application they have submitted scored 80+.
Ask: "Are these the final answers for <Company> — <Role>?" On yes, set status `ready`.

## 7. Fill the form (Chrome, via `form-filler`)
0. `git pull --rebase` and re-check the tracker row and `log.md` (CLAUDE.md rule 17). Stop if the job is already `applied`/`interview`/`rejected` or submitted.
Browser work runs in the `form-filler` agent so screenshots and page text stay out of this session's context. Don't drive Chrome here yourself, except for a one-off check the user asks for.
1. Run `evaluator` mode `final <id>`. If it isn't `clear`, show the problems and stop.
2. Cover letter (CLAUDE.md rule 7): if one is needed and the user agrees for this job, run `form-filler` mode `flowcv <id>`, then move the downloaded PDF to `applications/jobs/<id>/<Your_Name>_Cover_Letter.pdf`.
3. Run `form-filler` mode `fill <id> <link>` (say whether to upload the cover-letter PDF). It fills from answers.md and profile.md, uploads, and stops before Submit.
4. If it returns a question not covered by answers.md or profile.md, or a blocker (sign-in, CAPTCHA), add an inbox item, set status `waiting`, log it, and move on to the next link (CLAUDE.md rule 14). Once they answers, rerun `fill` to continue; it resumes from `log.md`.
5. **Stop before Submit.** `git pull --rebase`, then re-check the tracker row and `log.md` (CLAUDE.md rule 17); if already `applied`/`interview`/`rejected` or submitted, stop and tell the user. Otherwise tell the user what's filled and what's blank, and ask them to check the tab. Then ask: **"Submit <Company> — <Role> now? (yes / no) — tracker: not yet applied"**
6. Only an explicit yes in reply to that question counts: run `form-filler` mode `submit <id>` quoting their yes. Anything else leaves it unsubmitted.

## 8. After submission
Once the confirmation page or email is seen:
- Tracker: status `applied`, Notes `applied <date>`. Then `python scripts/tracker.py`: its submitted count must match applied.xlsx (0 errors).
- `log.md`: one line.
- `applications/applied.xlsx`: append a row to the track's sheet with openpyxl (electronics/building-services → "Engineering", consulting → "Consulting", patent → "Patent Law"). Status `Application submitted`; Rolling/CV/Cover Letter as Yes/No; Answers = the answers.md path; copy the row above's formatting and extend the auto-filter. If the save fails, ask the user to close Excel.
- `answer-bank/past-answers.md`: under "## Pipeline answers (tagged)" add `### <Company> — <Role> (<date>)`, then each final answer as `**[<type>]** <question>` + the answer. Types: motivation, why-company, teamwork, technical-project, failure, leadership, other.
- Update the tracker header's coverage line (count per type). When motivation, teamwork, technical-project, failure and why-company each have at least 2, tell the user: "The answer bank now covers the common question types, so /run lite is ready for mass-apply roles."

- **Recruiter message offer:** after the confirmation, ask once: "Draft a short LinkedIn message to the recruiter or hiring manager at <Company> about this application? (yes / no)". On yes, run the `outreach` agent (sonnet) for this job only: read-only LinkedIn search, one person (graduate recruiter or hiring manager), a short message that references the application just submitted, logged in `applications/contacts.md` and saved with the job. The user sends it themselves; never connect or message (the outreach skill). On no, move on.

End: commit and push (`apply: <company> <role>`), then "Mode done." (see CLAUDE.md rule 10 on /clear)
