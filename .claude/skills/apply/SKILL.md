---
name: apply
description: Full application cycle for roles the user cares about. Draft and review (or pick up an existing draft), fill the form in Chrome, take their one review, and submit only on their explicit yes.
argument-hint: "<job link> [<job link> ...]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links: `$ARGUMENTS`. Start: `git pull --rebase`. For each link:

## 1–5. Draft and review
`.claude/skills/draft/SKILL.md` steps 1–5 (it picks up an existing draft). A draft more than 7 days old: fetch the link once and run that file's "Still open?" check first. Several links: draft them all, then fill one at a time. A `/run prep` job starts from its existing `answers.md` and `cover-letter.md`.

## 6. Fill, then your single review
Browser work runs in form-filler, never here (rule 10).
1. Rule-17 check. If the inbox has Decided items for this job, evaluator `decided <id>` (opus medium) first: apply its keep/undo lines, queue NEEDS USER (rule 18). evaluator `final <id>` (sonnet medium); if not `clear`, show the problems and stop.
2. form-filler `fill <id> <link>` (sonnet medium): fills from answers.md and profile.md, uploads, stops before Submit (rule 6). A question it can't answer or a blocker → inbox item (rule 14), next link; once they answer, rerun `fill` (it resumes from `log.md`). Status `ready`.
3. The user reviews the filled form once: the tab URL, what's filled and blank, answers (question → answer + word count), chair verdict, score and 3 edits, the CV uploaded, and every assumption made. Under 80 (verdict not `submit`): say so plainly; every application they have submitted scored 80+. If a cover letter exists, ask whether to make the FlowCV PDF (rule 7).
4. Edits → answer-optimiser revise with their words, then `fill` again. FlowCV yes → form-filler `flowcv <id>`, move the PDF to `applications/jobs/<id>/Your_Name_Cover_Letter.pdf`, then `fill` to upload it.

## 7. Submit
`git pull --rebase` and the rule-17 check again; evaluator `decided <id>` again if Decided items appeared since step 6. Ask the submit question (rule 1). Only an explicit yes counts: tell them which Chrome tab holds the filled form (the one form-filler left open) and never navigate or reload it, since that can wipe the answers, and say "Submit is yours to click". Agents never submit. When they say it's sent (or the confirmation email arrives), go to step 8.

## 8. After submission
Once the confirmation page or email is seen:
- Tracker: status `applied`, Notes `applied <date>`, Reply `none`. `python scripts/tracker.py`: submitted count must match applied.xlsx (0 errors).
- `log.md`: one line.
- `applications/applied.xlsx`: append a row to the track's sheet with openpyxl (electronics/building-services → "Engineering", consulting → "Consulting", patent → "Patent Law"). Status `Application submitted`; Rolling/CV/Cover Letter as Yes/No; Answers = the answers.md path; copy the row above's formatting and extend the auto-filter. For the Cover Letter column and the exact role title, use the sent letters (<TODO: where you keep them, e.g. a Google Doc named in `answer-bank/README.md`>). If the save fails, ask the user to close Excel.
- `answer-bank/past-answers.md`: under "## Pipeline answers (tagged)" add `### <Company> — <Role> (<date>)`, then each final answer as `**[<type>]** <question>` + the answer. Types: motivation, why-company, teamwork, technical-project, failure, leadership, other.
- Update the tracker header's coverage line (count per type). When motivation, teamwork, technical-project, failure and why-company each have 2+, tell the user: "The answer bank now covers the common question types, so /run lite is ready for mass-apply roles."
- Ask once: "Draft a short LinkedIn message to the recruiter or hiring manager at <Company> about this application? (yes / no)". On yes, run the `outreach` agent (sonnet medium) for this job only: one person (graduate recruiter or hiring manager), a short message referencing the application, logged in `applications/contacts.md`. The user sends it themself.

End: commit and push per rule 20 (`apply: <company> <role>`), then "Mode done."
