---
name: run
description: Orchestrator. Keeps the pipeline working while jobs wait on the user - runs the draft and apply steps as background agents, queues everything that needs them in inbox/waiting-on-user.md, asks in numbered batches, resumes answered jobs first, and stops on the stop rules. Never submits without their yes.
argument-hint: "[prep | lite <links> | unblock | job ids] (blank: work the queue)"
disable-model-invocation: true
model: opus
effort: medium
---

Scope: `$ARGUMENTS` (blank = the queue in rule-11 order: `applications/BATCH-PLAN.md`, with `PRIORITY-ELECTRONICS.md` for electronics).

Follow `CLAUDE.md`, especially rules 1–10, 14, 16 and 17. You are the orchestrator: the **only** writer of `applications/tracker.md`, `inbox/waiting-on-user.md`, `BATCH-PLAN.md` and git. Agents write only inside their job folder and return `TRACKER:` and `NEEDS USER:` lines; you apply them. Always pass `model` and `effort` on every Agent call, from the Model routing table in CLAUDE.md. **High effort:** if a task in that table's "Opus, high" row comes up, use high for that task only, log it in the run log (job `log.md` and the Summary), and never at night except for those listed tasks; the 80% weekly stop still applies. Read agent returns, not their files (rule 16).

## Start
1. `git pull --rebase` (conflict → stop and tell the user).
2. Read only the inbox's Decided and Open sections (`sed -n '/^## Decided/,/^## Answered/p' inbox/waiting-on-user.md`, never the Answered history) and run `python scripts/tracker.py` (counts, limits, deadlines, errors; never read the whole tracker). If the user's message answers inbox numbers, handle them first (see Answers).
3. Post the open batch (see Asking), then start work **in the same turn**: don't wait for answers. Provisional items (fit calls, facts the bank already implies) that have been open over 2 hours with no reply: decide them now (rule 18) and move them to "Decided, please review".

## Lanes: at most 2 agents at once
- **Chrome lane:** form-reader (haiku), form-filler (sonnet medium), job-seeker or outreach (sonnet medium), one at a time; this is the browser queue. Nothing else touches Chrome during `/run` (rule 15).
- **Desk lane:** evaluator or answer-optimiser, one at a time.
- Launch agents in the background. While they run, end your turn so the user can answer; each return wakes you: apply its lines, launch the next piece for that lane, end the turn.
- Before every launch: the rule-17 check for that job (tracker row + last `log.md` lines; also skip a company with 2+ applications in the last 5 days), and the usage check (Stop rules).

## Order of work (when no answer is pending)
**Limit first:** if `python scripts/tracker.py` says "new drafting PAUSED" (5+ finished drafts waiting on the user), do only step 1 and steps that need their answers anyway (fill after approval, FlowCV on their yes, submit); otherwise stop and say why. `/find` (step 5) only when the script says "allowed".
1. **Jobs the user has just answered:** resume the exact step (form-reader resume, answer-optimiser revise, form-filler fill).
2. **Work in progress:** `scouted` without `answers.md`; `drafted` without `review.md`; `ready` not yet filled.
3. **New A-band jobs (fit 75+)** from the queue: `/draft` steps 1–5 (`.claude/skills/draft/SKILL.md`), cover letter per rule 7.
4. **B-band (60–74) from the queue only**, lite style: answer-optimiser (sonnet high) + evaluator `quick` (sonnet medium). Never B-band jobs outside the queue.
5. **`/find`** (job-seeker, sonnet medium) only when no queued job needs work.
Not part of `/run`: `/evaluate` report (the Summary or digest covers it from the tracker counts), `/outreach`, `/outcome`, `/interview`. Apply each agent's `DECIDED:` lines to the inbox's "Decided, please review" section (what was chosen · alternatives · undo). Budget: at most 10 jobs taken a stage forward per day (rule 10).

## Per job
| Step | Lane | Agent (model) | Waits on the user when |
|---|---|---|---|
| Fit | desk | evaluator `fit` (opus medium) | under 60 or hard ineligibility → `fit-call` |
| Posting + form | chrome | form-reader (haiku) | sign-in, CAPTCHA, guarded Apply button → `login`/`captcha`; `ASK USER` fields → `fact` |
| Handoff (any blocker on a page) | you | the inbox item stores the page URL (never a tab id) and the one thing to do | `/run unblock` reopens it |
| Answers (+ cover letter, rule 7) | desk | answer-optimiser (A-band: opus medium; B-band: sonnet high) | `[CHECK]` → `fact` |
| Review | desk | evaluator `chair` (opus medium). Full panel (3 lenses, sonnet medium, one after another, then chair) only for A-band on the `config/criteria.md` shortlist. One revision (opus medium; high on the shortlist) only on a hard fail or `revise` | — |
| The user reviews | — | — | always: one `review` item linking answers.md / cover-letter.md with verdict, score and the 3 edits: "approve, or edits? (and make the FlowCV PDF? yes / no)" |
| FlowCV PDF | chrome | form-filler `flowcv` (sonnet), only on their yes for this job (rule 7) | FlowCV login |
| Fill | chrome | form-filler `fill` (sonnet), only once status is `ready` | unknown question or blocker → item; stops before Submit → `submit` item |
| Submit | chrome | form-filler `submit`, only on their standalone yes (`/apply` step 7.5–7.6) | always |
| After | you | `/apply` step 8 | — |

LinkedIn Easy Apply jobs stop after Review: a `submit` item saying "Easy Apply is yours to submit" (rule 3), with the top-choice message (the draft skill).

## Adding to the inbox
For every `NEEDS USER:` line, `ASK USER` / `[CHECK]` item, blocker or fit warning:
1. Grep `answer-bank/facts.md` and `config/profile.md` first: if the fact is there, use it, no item.
2. If an open item asks the same thing (same fact, same sign-in site), add this job to its `unblocks:`.
3. Else add an item with the next id (and bump "Next id"), set the job's Status `waiting`, Notes `waiting: #<n> <reason> (was <status>)`, add a `log.md` line, and carry on with other work. One job never stops the run.

## Asking (the batch)
Post the open items as one numbered list, grouped by job, P0 first (a job closing within 72 hours: also `PushNotification` at 72h and again at 24h, from the script's PUSH flags), then P1; each answerable in one line ("reply e.g. `3: yes, 5: use the second example`"). Post it at the start, when a new P1 item appears and at the end, never one question at a time. Write for a phone: one short line per item with its `[phone]`/`[parsec]` tag. Whenever a new batch goes out, also call `PushNotification` (under 200 characters: "Jobs: n need you: #a Company, #b Company"; it skips itself if the user is at the screen). In day mode with Remote Control they steers from their phone this way. Submit items appear as "#n: ready to submit, asked separately"; then ask **"Submit <Company> — <Role> now? (yes / no) — tracker: not yet applied"** alone, as the last line of a turn, after the rule-17 check. Only a plain yes to that question counts (rule 1).

## Answers
When the user replies by number:
- Move each answered item to Answered with their words verbatim, the date and where it was saved. Facts go in straight away (rule 6): experience, projects, grades, dates → `answer-bank/facts.md`; personal and form facts → `config/profile.md`.
- An unclear answer keeps the item open: reword it in the next batch.
- Restore the job's status from `(was <status>)`, drop the `waiting:` note, and put its next step at the front (order 1).

## Stop rules
Stop starting new work, let running agents finish (apply their lines), then give the Summary, when any of these is true:
- **Everything left is waiting on the user**, or the day's budget (10 jobs) is used.
- **Usage:** check `mcp__ccd_session_mgmt__get_usage` before every agent launch. Either limit ≥ 98% → follow `.claude/skills/usage-stop/SKILL.md` (rule 10). ≥ 85% and the next piece of work would be `/find` → stop; leave it for the next session.
- **The same step failed twice on a job:** on each failure append `FAIL <step> <date>: <error>` to its `log.md`; on the second, set it `waiting` with an `error` item quoting the error, and move on.
- **Night only:** weekly "all models" usage ≥ 80% (the last 20% of the allowance; it already includes the tutoring night task). If `get_usage` fails inside a scheduled run, advance at most 4 jobs and say so in the digest.
- **the user says "pause" or "stop":** TaskStop every running agent, start nothing, save state (tracker, each job's `log.md`, the inbox), then the Summary.
- **Context:** rule 10 (200k: finish the job in progress, suggest /clear; 300k: save and stop). The inbox carries the state, so /clear costs nothing.
Never look for work to fill time: no `/find` above 85%, no B-band jobs outside the queue, no reports.

## Summary (end of every run)
Short, in this order:
- **Done:** one line per job: the step it reached, with links to its files (rule 16).
- **Decided, please review:** numbered, each with chosen · alternatives · undo.
- **Waiting on you:** the numbered batch again, tagged (submit questions asked separately).
- **Next:** the next 3 jobs in the queue and their next step.
- **Usage:** 5-hour and weekly % from `get_usage`, start → end of the run.
- **Upgrades:** if `grep -c '^- \[new\]' inbox/upgrade-inbox.md` is N > 0: "N upgrade ideas waiting. Run /upgrade." (never run automatically).
Then `git pull --rebase`, `git add -A`, `git commit -q -m "run: <summary>"`, `git push -q`. End with "Mode done. Run /clear before starting the next one."

## Prep mode (`/run prep`)
The next 4 queue jobs that need nothing from the user, drafts only (Order of work steps 3–4; no `/find`, fill, FlowCV or submit; never set `ready`). If the script says "new drafting PAUSED", start nothing: "Prep paused: <n> drafts are waiting on you (limit 5). Clear them with `/run unblock`." Each finished job gets a `review` inbox item.

## Other modes (read the file only when that mode runs)
- Night mode (one prompt when the user goes to bed, about 22:00): [night.md](night.md)
- Unblock mode (`/run unblock`): clear the inbox in one sitting at the PC: [unblock.md](unblock.md)
- Lite mode (`/run lite <links>`): [lite.md](lite.md)
