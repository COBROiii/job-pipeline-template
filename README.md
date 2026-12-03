# Job application pipeline

A job application assistant that runs inside Claude Code. Give it a job link and it reads the ad, scores your fit, drafts answers in your own voice, has a reviewer check them and fills the form in Chrome. It never presses Submit until you say yes. **New here? Start with [USER_GUIDE.md](USER_GUIDE.md)** (setup, your first application, the daily routine). This file is the map; the rules are in `CLAUDE.md`; each command's steps are in `.claude/skills/<command>/SKILL.md`.

## Commands
```
 /run                orchestrator: drafts and fills with background agents, queues everything that needs you
                     in inbox/waiting-on-user.md (reply by number), carries on with jobs that don't
 /run prep           next 4 queue jobs, drafts only
 /run ahead          a second chat working queue positions 10 down to 6 while /run does 1–5
 /run unblock        clears the inbox one item at a time, at the PC
 /run ahead          a second chat working further down the queue in parallel (run/ahead.md)
 /find               LinkedIn + boards + careers pages ──► tracker, then one batch fit score (15 new roles)
 /evaluate <link>    fit score /100 ──► jobs/<id>/fit.md   (blank: tracker.py stats, no agent)
 /draft <link>       ad + fit ► CV + outreach ► form-reader ► answer-writer ► check_answers ► chair ► edits or one revision
 /apply <link>       picks up the draft ► FlowCV PDF ► fills the form ► you review it once ► "Submit <Company> now?"
 /interview <co>     interview prep ──► jobs/<id>/prep.md (add `practice` for a mock, `debrief <notes link>` after one)
 /outcome [co]       records a rejection or assessment (blank: finds them in Gmail)
 /outreach <co>      finds up to 3 people and drafts messages you send ──► contacts.md
 /outreach discover   lists mid-size firms with no posting, you pick, then the same people-finding
 /upgrade            works through inbox/upgrade-inbox.md (one run a week; every adoption removes something)
```
Everything is saved in files, so you can stop after any step and pick up later.

## Statuses (tracker Status column)
`found` → `scouted` (ad and form read) → `drafted` (answers written and reviewed) → `ready` (form filled to the last page before Submit; waiting for your one review and your yes) → `applied` → `interview` / `rejected`.
Side exits: `waiting` (needs you; Notes start `waiting: #<n>`, the open inbox item), `skipped` (under A-band, or dropped), `closed` (posting gone or deadline passed, on hard evidence). `skipped`, `closed` and `rejected` rows live in `tracker-archive.md`.

## Scores
- **Fit /100** (evaluator `fit`, batched): **A** 75+ is drafted; anything lower, a role type outside `config/criteria.md`, an excluded employer, or a role needing sponsorship without it is skipped and logged.
- **Answers** (evaluator `chair`): no score or verdict. It lists hard fails, one-line panel notes, 3 exact edits and a CV line. No hard fails → Claude applies the 3 edits; any hard fail → one answer-writer revision. Every job then gets `check_answers.py` and evaluator `final` before the form is filled.
- **Reply** column: what came back (`none`, `assessment`, `interview`, `rejected`, with dates), so fit can be checked against results.

## Day to day
- **Session start:** Claude lists what is waiting on you, grouped by what you must do (all sign-ins together, all reviews together).
- **The inbox** `inbox/waiting-on-user.md` holds everything waiting on you, numbered, tagged `[phone]` (answer in a line) or `[parsec]` (needs the screen). Reply `3: yes, 5: use the first example`. `/run unblock` reopens each blocked page.
- **The queue:** `python scripts/tracker.py queue` (queued tracks only: closest deadlines first, then best fit). `python scripts/tracker.py` shows counts, limits, deadlines, replies by fit band, the submit-guard check and errors; `stats` shows replies by source, role type and (older reviews) the old chair verdict.
- **Answer check:** `python scripts/check_answers.py <id>` (or a folder path): counts against limits, leftover `[CHECK`, stale claims (the `STALE` list in the script), blank required questions, other companies' names, layout. Runs before the chair, so the chair only judges.
- **Submitting:** agents fill to the last page; after your yes to "Submit <Company> — <Role> now?" Claude points you to the filled tab and you click Submit yourself. A hook (`.claude/hooks/submit-guard.next.js`, needs Node) blocks every submit-like click by Claude; test it with `node .claude/hooks/test/submit-guard.next.test.js`.
- **Git:** sessions pull at the start; each command commits only its own files and pushes. Nothing is committed automatically at session end.
- `/clear` when Claude suggests it. Update `answer-bank/facts.md` first when anything changes; it overrides older answers.

## Where things live
| Where | What |
|---|---|
| `applications/tracker.md`, `tracker-archive.md` | One row per job; checked by `scripts/tracker.py` |
| `applications/jobs/<id>/` | posting, questions, fit, research, answers, cover letter, review, outreach, log |
| `applications/applied.xlsx` | Submitted applications, one sheet per track |
| `applications/contacts.md` | Outreach contacts |
| `answer-bank/` | Facts, stories, past answers, cover letters, outreach templates, interview notes (read its README first) |
| `config/` | `criteria.md` (titles, exclusions), `sources.md` (where to search), `target-companies.md`, `profile.md` (form fields, diversity answers) |
| `cv/`, `documents/` | The two CVs (`cv/SWAPS.md` for project swaps), transcripts and certificates |
| `inbox/` | `waiting-on-user.md`, `upgrade-inbox.md` (ideas and pipeline mistakes) |
| `.claude/` | skills (commands), agents, hooks, settings |

## Setup (once)
1. Install Claude Code (https://code.claude.com/docs/en/setup), Git (Git Bash on Windows), Node.js and Python (`pip install -r requirements.txt`). Run `claude`, then `/login` with your Claude account (not an API key, or the browser tools won't work).
2. Clone your **private** copy; on two computers, clone on both.
3. Fill every `TODO` in `CLAUDE.md`, `config/` and `answer-bank/facts.md` (ask Claude to interview you). CVs go in `cv/` as PDF plus `.md`.
4. Install the **Claude in Chrome** extension, start `claude --chrome` when a form must be read or filled, check `/chrome` says Enabled, and sign in to job sites yourself.
5. Check: `/agents` lists job-seeker, form-reader, form-filler, answer-writer, evaluator, outreach; `/evaluate` with nothing after it reads the tracker.

## Troubleshooting
| Problem | Fix |
|---|---|
| "Browser extension is not connected" | Restart Chrome and Claude Code, then `/chrome` → Reconnect |
| Browser stops mid-form | A dialog may be blocking it; dismiss it and tell Claude to continue |
| Agent not found | Start `claude` inside the `job-pipeline` folder |
| Workday wants an account | Create it yourself, sign in, tell Claude to continue |
| Answers sound generic | Add a strong recent answer for that type to `answer-bank/past-answers.md` |
