---
name: draft
description: Read a job ad, score fit, pick the CV, read the form, draft answers and review them, without filling the form. Saves everything so /apply can submit later.
argument-hint: "<job link> [<job link> ...] (optionally paste the questions after a link)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Job links (and any pasted questions): `$ARGUMENTS`

Follow the rules in `CLAUDE.md`. Run `git pull --rebase` first; if it conflicts, stop and tell the user. Subagents: `evaluator`, `form-reader`, `answer-optimiser`. Don't read the answer bank yourself; the subagents do. Agents never edit the tracker (CLAUDE.md rule 9): apply each `TRACKER: <id> | <Column>=<value> | Notes+=<text>` line they return to that row yourself, and turn each `NEEDS USER:` line into an inbox item (rule 14).

For each link, in order:

## 1. Job ad and fit
- Find the job in `applications/tracker.md` or `tracker-archive.md` (same link, or same company + title + location). If none, add a row (status `found`). Job ID = `company-role`, lowercase, hyphens, ~40 chars.
- **Check local files first; never redo a step whose file exists.** The repo (just pulled) is the store. In `applications/jobs/<id>/`: `posting.md` → don't re-read the ad · `fit.md` → don't re-run fit · `research.md` → don't re-research · `questions.md` with `Status: COMPLETE` → skip step 3 · `answers.md` → skip to step 5 (or past it if `review.md` exists). Say which steps you're skipping and why. Redo one only if the user asks or the file says it's stale.
- Read the ad (WebFetch; Chrome only if it needs JavaScript) and save the full text, dates and URL to `applications/jobs/<id>/posting.md`. Postings disappear, so capture all of it.
- **Still open?** Judge the page you just fetched before scoring (no extra fetch):
  - **Closed** needs clear evidence: "applications have closed", "no longer accepting applications", "this vacancy has closed", "position has been filled", "closed on <past date>", a deadline already passed, a 404, or a redirect to a generic careers page. Stop this job: tracker status `skipped`, Notes "closed (seen <date>)", one line in `log.md`, then the next link.
  - **Inconclusive** is everything else: empty or JavaScript-only page, 403 (Gradcracker often), or the role simply not listed. Never treat it as closed: try the employer's own page once, then say so and carry on.
  - "May close early" / "once filled": add "apply early" to Notes; it is still open.
- Run `evaluator` mode `fit` for this ID. **Thresholds (fit /100):** 75+ (A) → suggest `/apply`. 60–74 → suggest `/run lite`. **Under 60 → heavy warning, never a block:** tell the user "⚠ Fit <n>/100 is below your 60 minimum: <reason>. Roles this weak rarely reach interview and cost the same usage. Apply anyway? (yes / no)" as a `fit-call` item in `inbox/waiting-on-user.md` (status `waiting`) and carry on with the next link; it is asked in the batch (rule 14). Same warning for any hard ineligibility (wrong graduation year, experience bar). On yes, carry on and note "applied below fit minimum" in Notes.

## 2. CV
Pick the CV from `cv/SWAPS.md`: technical ("the user CV") for electronics, patent and building-services; "the user CV - Other" for consulting. Write it in the tracker's CV column. Suggest which skill to list first and whether a project from Notion "CV points" should be swapped in (fetch the live Notion page if the connector is available, else `answer-bank/cv-points.md`). Suggest only; never edit a CV.

## 3. Questions
- If the user pasted the questions, save them to `questions.md` and skip the browser.
- If `questions.md` exists with `Status: PARTIAL` or `BLOCKED`, add its `ASK USER` items and the blocker to `inbox/waiting-on-user.md`, set status `waiting`, log it in `log.md`, and move on to the next job (CLAUDE.md rule 14). Once they answers, run `form-reader` in **resume** mode: "Resume <id>: questions.md already covers <steps>; start at <first unread step> and add to the file, don't rewrite it."
- Otherwise run `form-reader` for this ID and link. Run form-readers one at a time (one Chrome window). If it returns `blocked` (login wall, CAPTCHA), add a `login` / `captcha` item to the inbox, set status `waiting`, log it, and move to the next link (rule 14).
- Set status `scouted`.

## 4. Draft
Run `answer-optimiser` for this ID (A-band: model opus, effort medium; B-band: sonnet, high; CLAUDE.md Model routing). It writes `research.md` first (3–5 sourced company facts) and uses them in "why this company" and motivation answers. Status `drafted`.

## 5. Review
1. `evaluator` mode `chair <id>` (model opus, effort medium). Only for A-band jobs on the shortlist in `config/criteria.md`, first run the three lenses (`review ats|hiring-manager|technical <id>`, sonnet medium, at the same time).
2. Only on a hard fail or verdict `revise`, send it back to `answer-optimiser` once on opus medium (high if the job is on the shortlist in config/criteria.md; log it) ("Revise answers.md using review.md: fix every hard fail and apply the 3 edits; keep everything else") and run `chair <id>` again. One revision only; after that the user decides.

## Report
Per job: fit score, verdict and score, hard fails left, the 3 edits, CV + swap suggestion, any `[CHECK: …]`, a claims check (each number, tool and date in answers.md and cover-letter.md → its source in `answer-bank/` or the CV; anything without one is flagged before they sees the draft), and the path `applications/jobs/<id>/answers.md`. Tell them `/apply <link>` picks this draft up.

End: commit and push (`draft: <short summary>`), then "Mode done." (see CLAUDE.md rule 10 on /clear)

## Standing rules (moved from CLAUDE.md, 2026-11-09)
28. **LinkedIn top-choice message.** Every LinkedIn Easy Apply job gets one extra drafted item in `answers.md`: `## LinkedIn top-choice message (LinkedIn Premium only)`, the text for "Mark this job as a top choice" (20–400 characters, count stated): why this job is their top choice and why they fits, verified facts only. Same item every time; the user pastes it and ticks the box themselves.

29. **Email sign-offs:** end every email draft with "Kind regards," and "the user" only. Never add a phone number or LinkedIn URL unless they explicitly says so. Attach the CV / cover-letter PDF to Gmail drafts via Chrome (the draft tool can't attach files).
