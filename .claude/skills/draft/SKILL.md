---
name: draft
description: Read a job ad, score fit, pick the CV, read the form, write the answers and have them reviewed and optimised, without filling the form. Saves everything so /apply can fill and submit later.
argument-hint: "<job link> [<job link> ...] (optionally paste the questions after a link)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links (and any pasted questions): `$ARGUMENTS`

Start: `git pull --rebase`. Subagents: evaluator, form-reader, answer-writer, outreach; they read the answer bank, you don't. Apply their `TRACKER:` lines and turn `NEEDS USER:` lines into inbox items (rules 9, 14).

For each link, in order:

## 1. Job ad and fit
- Find the job in `tracker.md` or `tracker-archive.md` (same link, or same company + title + location). If none, add a row (status `found`) after `scripts/tracker.py check` (rule 17). Job ID = `company-role`, lowercase, hyphens, ~40 chars.
- **Never redo a step whose file exists** in `applications/jobs/<id>/`: `posting.md` → don't re-read the ad · `fit.md` → no fit run · `research.md` → no research · `questions.md` with `Status: COMPLETE` → skip step 3 · `answers.md` → skip to step 5 (or past it if `review.md` exists). Say what you skip. Redo only if the user asks or the file says it's stale.
- Read the ad (WebFetch; Chrome via form-reader only if it needs JavaScript) and save the full text, dates and URL to `posting.md`.
- **Still open?** Judge the page you just fetched:
  - **Closed** needs clear evidence: "applications have closed", "no longer accepting applications", "position has been filled", "closed on <past date>", a passed deadline, a 404, or a redirect to a generic careers page. Status `closed`, Notes "closed (seen <date>)", one `log.md` line, next link.
  - **Inconclusive** is everything else (empty or JavaScript-only page, 403, role not listed). Never treat it as closed: try the employer's own page once, say so, carry on.
  - "May close early" / "once filled": add "apply early" to Notes.
- A `fit.md` marked "(listing only)" is re-scored once `posting.md` exists (it was scored from the tracker row alone).
- evaluator `fit <id>` (sonnet medium; several links → one launch with all their ids; `RESCORE:` ids → one opus medium launch "fit <ids>, re-score", as in the find skill step 5). Under 75 or Drop → `skipped` with its reason, logged, next link (rule 11). If the user named this link themself, tell them the score and reason in the Report instead, and carry on only if they say so.

## 2. CV and outreach
- Pick from `cv/SWAPS.md` and write it in the tracker's CV column. Suggest which skill to list first and any project swap from Notion "CV points" (live page if the connector is on, else `answer-bank/cv-points.md`); rule 5.
- **Outreach, at the start** (so the contacts can say whether the role is worth it): skip if `applications/contacts.md` already has contacts at the company. Fit 80+: run the outreach agent now, without asking, per `.claude/skills/outreach/SKILL.md` "Company or job ID" (Chrome lane; the user sends every message). Fit 75–79: one inbox line, "Outreach to <Company> before applying? (yes / no)", quoting the posting lines per rule 11.

## 3. Questions
- Pasted questions → save to `questions.md`, no browser.
- `questions.md` with `Status: PARTIAL` or `BLOCKED` → inbox item (rule 14), next job. Once they answer, form-reader (haiku) in **resume** mode: "Resume <id>: questions.md already covers <steps>; start at <first unread step> and add to the file, don't rewrite it."
- Otherwise form-reader (haiku), one at a time. `blocked` → `login` / `captcha` item (rule 14), next link.
- Status `scouted`.

## 4. Generate answers
answer-writer (opus medium). It writes `research.md` first (3–5 sourced company facts), then `answers.md` and, per rule 7, `cover-letter.md`. Every LinkedIn Easy Apply job also gets `## LinkedIn top-choice message (Premium)` in `answers.md`: the text for "Mark this job as a top choice" (20–400 characters, count stated), why it is their top choice and why they fits, verified facts only; the user pastes it and ticks the box themself. Status `drafted`.

## 5. Optimise answers
1. `python scripts/check_answers.py <id>`.
2. evaluator `chair <id>` (opus medium) with that output pasted.
3. By hard fails (the chair gives no score or verdict):
   - **none:** apply the chair's 3 edits yourself with Edit (each quotes the exact sentence; skip one whose sentence isn't found and say so), log "chair edits applied". No second chair.
   - **any:** answer-writer once (opus medium): "Revise answers.md using review.md: fix every hard fail and apply the 3 edits; keep everything else". One revision only.
4. **Always, on the text that will be filled:** `check_answers.py`, then evaluator `final <id>` (sonnet medium) with its output. Not `clear` → fix a wording problem yourself with Edit and rerun both once; a missing fact → `[CHECK]` and an inbox item; still not clear → it goes to the user's review with the problems listed.
   - A Panel line saying the role looks not worth applying to: quote it in the Report; it is an observation, not a gate.

## Report
Per job: fit score, hard fails found and how they were fixed, the edits applied (and any skipped), hard fails left, CV + swap suggestion, any `[CHECK: …]`, outreach started or asked, and a link to `answers.md`. `/apply <link>` picks this draft up.

End: commit and push per rule 20 (`draft: <summary>`), then "Mode done."
