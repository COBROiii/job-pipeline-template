---
name: apply
description: Full application cycle. Draft and optimise (or pick up an existing draft), make the cover-letter PDF, fill the form in Chrome, take the user's one review, and ask the submit question; they clicks Submit.
argument-hint: "<job link> [<job link> ...]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links: `$ARGUMENTS`. Start: `git pull --rebase`. For each link:

## 1–5. Draft and optimise
`.claude/skills/draft/SKILL.md` steps 1–5 (it picks up an existing draft). A draft more than 7 days old: fetch the link once and run that file's "Still open?" check first. Several links: draft them all, then fill one at a time. A `/run prep` job starts from its existing `answers.md` and `cover-letter.md`.

## 6. PDF, fill, then the user's single review
Browser work runs in form-filler, never here (rule 10).
1. Rule-17 check. If `answers.md` or `cover-letter.md` changed since `review.md` (other than the logged "chair edits applied") and `final` hasn't run on that version: `python scripts/check_answers.py <id>`, then evaluator `final <id>` (sonnet medium) with its output; if not `clear`, show the problems and stop.
2. Cover letter exists and no PDF yet: form-filler `flowcv <id>` (sonnet medium); move the PDF from Downloads to `applications/jobs/<id>/Cover_Letter.pdf` (rule 7). FlowCV sign-in → `login` item (rule 14), carry on with the fill and upload the PDF in a later `fill`.
3. form-filler `fill <id> <link>` (sonnet medium): fills from answers.md and profile.md, uploads CV and PDF, stops before Submit (rule 6). A question it can't answer or a blocker → inbox item (rule 14), next link; once they answer, rerun `fill` (it resumes from `log.md`). Status `ready`.
4. the user reviews the filled form once: the tab URL, the 2–4 posting lines that matter (rule 11), what's filled and blank, answers (question → answer + word count), hard fails found and how they were fixed, the chair edits applied (and any skipped), the CV and letter uploaded, and every judgement call and routine pick made (rule 18).
5. Their edits → answer-writer revise with their words (or apply small edits yourself with Edit), `check_answers.py`, `final`, then `fill` again.

## 7. Submit
`git pull --rebase` and the rule-17 check again. Ask the submit question (rule 1). Only an explicit yes counts: tell them which Chrome tab holds the filled form (the one form-filler left open) and never navigate or reload it, since that can wipe the answers, and say "Submit is yours to click". Agents never submit. When they say it's sent (or the confirmation email arrives), go to step 8.

## 8. After submission
Once the confirmation page or email is seen:
- Tracker: status `applied`, Notes `applied <date>`, Reply `none`. `python scripts/tracker.py`: submitted count must match applied.xlsx (0 errors).
- `log.md`: one line.
- `applications/applied.xlsx`: append a row to the track's sheet with openpyxl, run with `py` (one sheet per track, named after the track ID; create it with the header row of the first sheet if missing). Status `Application submitted`; Rolling/CV/Cover Letter as Yes/No; Answers = the answers.md path; copy the row above's formatting and extend the auto-filter. For the Cover Letter column and the exact role title, use the sent letters (<TODO: where you keep them, e.g. a Google Doc named in `answer-bank/README.md`>). If the save fails, ask the user to close Excel.
- `answer-bank/past-answers.md`: under "## Pipeline answers (tagged)" add `### <Company> — <Role> (<date>)`, then each final answer as `**[<type>]** <question>` + the answer. Types: motivation, why-company, teamwork, technical-project, failure, leadership, other.
- Update the tracker header's coverage line (count per type).
- Outreach already ran or was asked at the draft stage (draft step 2); don't ask again.

End: commit and push per rule 20 (`apply: <company> <role>`), then "Mode done."
