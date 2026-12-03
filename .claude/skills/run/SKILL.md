---
name: run
description: Orchestrator. Keeps the pipeline working while jobs wait on the user - runs the draft, fill and submit steps as background agents, queues everything that needs them in inbox/waiting-on-user.md, asks in numbered batches, resumes answered jobs first, and stops on the stop rules. Never submits without their yes.
argument-hint: "[prep | ahead | unblock | job ids] (blank: work the queue)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Scope: `$ARGUMENTS` (blank = `python scripts/tracker.py queue`, rule 11).

You are the main session: the only writer of the tracker, the inbox and git (rule 9). Apply each agent's `TRACKER:` / `NEEDS USER:` lines; read agent returns, not their files (rule 16). An agent return that says something is missing, gone or lost is passed to the user only with its evidence (a screenshot or quoted page text); without that, have it checked first. Every Agent call names `model` and `effort` (rule 8).

## Start
1. `git pull --rebase` (rule 20).
2. Session start per rule 14: `python scripts/tracker.py`, then only the inbox's Open section (`sed -n '/^## Open/,/^## Answered/p' inbox/waiting-on-user.md`). If the user's message answers inbox numbers, handle them first (Answers).
3. Scope: blank = queue positions 1–5 (`python scripts/tracker.py queue 10`); positions 6–10 are run-ahead's (ahead.md). Post the open batch (Asking) and start work in the same turn; don't wait for answers.

## Lanes: at most 2 agents at once
- **Chrome lane:** form-reader (haiku), form-filler, job-seeker or outreach (sonnet medium), one at a time. Nothing else touches Chrome (rules 10, 15). One exception: `/find` step 3's two job-seeker calls may run in parallel, each in its own tab group, under the conditions stated there (no other Chrome agent in this chat, no run-ahead chat active, 5-hour meter under 80%).
- **Desk lane:** evaluator or answer-writer, one at a time. `check_answers.py` and applying chair edits are yours (no agent).
- Launch agents in the background and end your turn so the user can answer; each return wakes you: apply its lines, launch the next piece for that lane, end the turn.
- Before every launch: the rule-17 check for that job, and the usage check (Stop rules).

## Order of work (when no answer is pending)
If `scripts/tracker.py` says new drafting is paused (rule 10), do only steps 1–2; otherwise stop and say why.
1. **Jobs the user has just answered:** resume the exact step (form-reader resume, answer-writer revise, form-filler fill).
2. **Work in progress:** `scouted` without `answers.md`; `drafted` not yet filled; `ready` with their review answered.
3. **New jobs** from the queue (A-band only, rule 11): the Per job steps.
4. **`/find`** only when no queued job needs work and the script allows it.
Not part of `/run`: `/evaluate` report, `/outreach`, `/outcome`, `/interview`. Budget per rule 10.

## Per job (fill-first, rule 6)
| Step | Lane | Agent (model) | Waits on the user when |
|---|---|---|---|
| Fit | desk | evaluator `fit` (sonnet medium), every unscored queue id in one launch | under 75 or Drop → `skipped`, logged, no question (rule 11) |
| Outreach | chrome | fit 80+: outreach agent (sonnet medium) without asking, unless `contacts.md` has the company; 75–79: one yes/no line in the batch (draft skill, step 2) | — |
| Posting + form | chrome | form-reader (haiku) | sign-in, CAPTCHA → `login`/`captcha`; `ASK USER` fields → `fact` |
| Generate answers (+ cover letter, rule 7) | desk | answer-writer (opus medium) | `[CHECK]` → `fact` |
| Optimise answers | desk, then you | `check_answers.py`, evaluator `chair` (opus medium) with its output; then per the draft skill step 5: apply the 3 edits yourself (no hard fails) or one answer-writer revision (any hard fail); then always `check_answers.py` + evaluator `final` (sonnet medium) | `final` not `clear` → `fact` |
| FlowCV PDF | chrome | form-filler `flowcv` (sonnet medium) for any job with a letter, no question; move the PDF to the job folder as `Cover_Letter.pdf` (rule 7) | FlowCV login |
| Fill | chrome | form-filler `fill` (sonnet medium) to the pre-submit stop, CV and PDF uploaded; status `ready` | unknown question or blocker → item |
| the user reviews | — | one `review` item: the form URL, the 2–4 posting lines that matter (rule 11), links to answers.md / cover-letter.md, hard fails found and how they were fixed, the chair edits applied, judgement calls and routine picks (rule 18) | always. Edits → answer-writer revise (or your Edit for small ones), `check_answers.py`, `final`, then `fill` again |
| Submit | you | on their yes (Asking): point them to the filled form's tab (never reload it); **the user clicks Submit** (rule 1) | always |
| After | you | `/apply` step 8 | — |

A blocked page's item stores its URL and the one thing to do (rule 14); `/run unblock` reopens it. LinkedIn Easy Apply jobs stop after the final check: one `review` item with the top-choice message, saying "Easy Apply is yours to submit" (rule 3).

## Adding to the inbox (rule 14)
Grep `answer-bank/` (facts, cv-points, stories, past-answers), `config/profile.md` and the Notion "CV points" page (if connected) first; if the fact is there, use it. Ask only what is truly missing, quoting what you found ("Your bank has X; does Y also hold?"). If an open item asks the same thing (same fact, same sign-in site), add this job to its `unblocks:`. Else add an item with the id from `python scripts/tracker.py next-id` and commit the inbox at once. One job never stops the run.

## Asking (the batch)
Post open items as one numbered list grouped by job, P0 first (a job closing within 72 hours; also `PushNotification` at 72h and 24h, from the script's PUSH flags), then P1. One short line per item with its `[phone]`/`[parsec]` tag, in plain words (no codes like "dup", "speculative"): whether the posting is open, the posting lines it turns on (rule 11), what each option means, your recommendation; decisions also via AskUserQuestion, not only as an inbox line. Answerable in one line ("`3: yes, 5: use the second example`"). Post it at the start, when a new P1 item appears and at the end, never one question at a time. With each new batch, `PushNotification` (under 200 characters: "Jobs: n need you: #a Company, #b Company").
Submit items appear as "#n: ready to submit, asked separately". After the rule-17 check, ask the submit question per rule 1. On their yes, point them to the filled form's tab (never navigate or reload it); no agent clicks Submit. When they say it's sent, run `/apply` step 8.

## Answers
When the user replies by number: move each answered item to Answered with their words verbatim, the date and where it was saved; save facts at once (rule 6). An unclear answer keeps the item open, reworded in the next batch. Restore the job's status (rule 14) and put its next step first.

## Stop rules
Stop starting new work, let running agents finish (apply their lines), then the Summary, when:
- Everything left waits on the user, or the day's budget is used (rule 10).
- **Usage:** check `mcp__ccd_session_mgmt__get_usage` at the start and before every launch. Over 80% on the 5-hour meter: one agent at a time (no second lane). Either limit ≥ 98% → rule 10. ≥ 85% and the next work is `/find` → stop.
- **The same step failed twice on a job:** each failure appends `FAIL <step> <date>: <error>` to its `log.md`; on the second, set it `waiting` with an `error` item quoting the error, and move on.
- **the user says "pause" or "stop":** TaskStop every running agent, save state (tracker, each `log.md`, the inbox), then the Summary.
- **Context:** rule 10.
Never look for work to fill time.

## Summary (end of every run)
Short, in this order:
- **Done:** one line per job: the step it reached, with links to its files.
- **Waiting on you:** the numbered batch again (submit questions asked separately).
- **Next:** the next 3 queue jobs and their next step.
- **Usage:** 5-hour and weekly %, start → end.
- **Upgrades:** if `grep -c '^- \[new\]' inbox/upgrade-inbox.md` is N > 0: "N upgrade ideas waiting. Run /upgrade."
Delete the Answered items `scripts/tracker.py` lists as over 14 days. End: commit and push per rule 20 (`run: <summary>`), then "Mode done. Run /clear before starting the next one." At the 200k context stop, write `inbox/resume.md` first (rule 10).

## Prep mode (`/run prep`)
The next 4 queue jobs that need nothing from the user, through Optimise answers only (Order of work step 3; no `/find`, fill, FlowCV or submit). They stay `drafted` for the next `/run` to fill. If drafting is paused (rule 10), start nothing: "Prep paused: <n> drafts are waiting on you (limit 5). Clear them with `/run unblock`."

## Other modes (read the file only when that mode runs)
- Unblock (`/run unblock`): [unblock.md](unblock.md)
- Ahead (`/run ahead`, a second chat in parallel): [ahead.md](ahead.md). While one runs, the main chat reads it too and follows its Claims, Git, Shared limits, Locks, Chrome and User sections.
