---
name: draft
description: Read a job ad, score fit, pick the CV, read the form, draft answers and review them, without filling the form. Saves everything so /apply can fill and submit later.
argument-hint: "<job link> [<job link> ...] (optionally paste the questions after a link)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links (and any pasted questions): `$ARGUMENTS`

Start: `git pull --rebase`. Subagents: evaluator, form-reader, answer-optimiser; they read the answer bank, you don't. Apply their `TRACKER:` lines and turn `NEEDS USER:` lines into inbox items (rules 9, 14).

For each link, in order:

## 1. Job ad and fit
- Find the job in `tracker.md` or `tracker-archive.md` (same link, or same company + title + location). If none, add a row (status `found`) after `scripts/tracker.py check` (rule 17). Job ID = `company-role`, lowercase, hyphens, ~40 chars.
- **Never redo a step whose file exists** in `applications/jobs/<id>/`: `posting.md` → don't re-read the ad · `fit.md` → no fit run · `research.md` → no research · `questions.md` with `Status: COMPLETE` → skip step 3 · `answers.md` → skip to step 5 (or past it if `review.md` exists). Say what you skip. Redo only if the user asks or the file says it's stale.
- Read the ad (WebFetch; Chrome via form-reader only if it needs JavaScript) and save the full text, dates and URL to `posting.md`.
- **Still open?** Judge the page you just fetched:
  - **Closed** needs clear evidence: "applications have closed", "no longer accepting applications", "position has been filled", "closed on <past date>", a passed deadline, a 404, or a redirect to a generic careers page. Status `skipped`, Notes "closed (seen <date>)", one `log.md` line, next link.
  - **Inconclusive** is everything else (empty or JavaScript-only page, 403, role not listed). Never treat it as closed: try the employer's own page once, say so, carry on.
  - "May close early" / "once filled": add "apply early" to Notes.
- evaluator `fit` (opus medium). A → suggest `/apply`; B patent → suggest `/run lite`; other B → stays `found`, paused (rule 11). **Under 60 or any hard ineligibility:** a `fit-call` item, never a block: "⚠ Fit <n>/100 is below your 60 minimum: <reason>. Roles this weak rarely reach interview and cost the same usage. Apply anyway? (yes / no)". Carry on with the next link; on yes, note "applied below fit minimum".

## 2. CV
Pick from `cv/SWAPS.md` and write it in the tracker's CV column. Suggest which skill to list first and any project swap from Notion "CV points" (live page if the connector is on, else `answer-bank/cv-points.md`); rule 5.

## 3. Questions
- Pasted questions → save to `questions.md`, no browser.
- `questions.md` with `Status: PARTIAL` or `BLOCKED` → inbox item (rule 14), next job. Once they answer, form-reader (haiku) in **resume** mode: "Resume <id>: questions.md already covers <steps>; start at <first unread step> and add to the file, don't rewrite it."
- Otherwise form-reader (haiku), one at a time. `blocked` → `login` / `captcha` item (rule 14), next link.
- Status `scouted`.

## 4. Draft
answer-optimiser (A-band opus medium; B-band sonnet high). It writes `research.md` first (3–5 sourced company facts) and uses them in "why this company" and motivation answers. Every LinkedIn Easy Apply job also gets `## LinkedIn top-choice message (Premium)` in `answers.md`: the text for "Mark this job as a top choice" (20–400 characters, count stated), why it is their top choice and why they fits, verified facts only; the user pastes it and ticks the box themself. Status `drafted`.

## 5. Review
evaluator `chair <id>` (opus medium). Only on a hard fail or `revise`: answer-optimiser once (opus medium): "Revise answers.md using review.md: fix every hard fail and apply the 3 edits; keep everything else", then `chair` again. One revision only; after that the user decides.

## Report
Per job: fit score, verdict and score, hard fails left, the 3 edits, CV + swap suggestion, any `[CHECK: …]`, a claims check (each number, tool and date in answers.md and cover-letter.md → its source in `answer-bank/` or the CV; anything without one is flagged), and a link to `answers.md`. `/apply <link>` picks this draft up.

End: commit and push per rule 20 (`draft: <summary>`), then "Mode done."
