# Job application pipeline

A job application assistant that runs inside Claude Code. Give it a job link and it reads the ad, scores your fit, drafts answers in your own voice, has a reviewer check them and fills the form in Chrome. It never presses Submit until you say yes. Rules are in `CLAUDE.md`; each command's details are in `.claude/skills/<command>/SKILL.md`.

## Commands
```
 /run                orchestrator: drafts and fills with background agents, queues everything that needs you
                     in inbox/waiting-on-user.md (reply by number), carries on with jobs that don't
 /run prep           next 4 queue jobs, drafts only        /run lite <links>   quick, answer-bank answers
 /run unblock        clears the inbox one item at a time   night               bedtime run (run/night.md)
 /find [category]    job-seeker ──► applications/tracker.md
 /evaluate <link>    fit score /100 ──► jobs/<id>/fit.md   (blank: search-wide report)
 /draft <link>       ad + fit ► CV pick ► form-reader ► answer-optimiser ► chair review (full panel: shortlisted A-band)
 /apply <link>       picks up the draft ► your edits ► fills the form ► stops before Submit ► "Submit <Company> now?"
 /interview <co>     interview prep ──► jobs/<id>/prep.md (add `practice` for a mock interview)
 /outcome [co]       records a rejection (blank: finds them in Gmail)
 /outreach <co>      finds 2–3 people and drafts messages you send ──► contacts.md
 /upgrade            works through inbox/upgrade-inbox.md (one run a week, at most 2 adoptions)
```
Everything is saved in files, so you can stop after any step and pick up later.

**Submitting:** only an explicit yes to "Submit <Company> — <Role> now?" submits. A hook (`.claude/hooks/submit-guard.next.js`, needs Node) blocks submit-like clicks until then; test it with `node .claude/hooks/test/submit-guard.next.test.js`.

## Setup (once)
1. Install Claude Code (https://code.claude.com/docs/en/setup), Git (Git Bash on Windows), Node.js and Python (`pip install -r requirements.txt`). Run `claude`, then `/login` with your Claude account (not an API key, or the browser tools won't work).
2. Clone your **private** copy; on two computers, clone on both. Sessions pull at start and push at the end.
3. Fill every `TODO` in `CLAUDE.md`, `config/` and `answer-bank/facts.md` (ask Claude to interview you). CVs go in `cv/` as PDF plus `.md`.
4. Install the **Claude in Chrome** extension, start `claude --chrome` when a form must be read or filled, check `/chrome` says Enabled, and sign in to job sites yourself.
5. Check: `/agents` lists job-seeker, form-reader, form-filler, answer-optimiser, evaluator, outreach; `/evaluate` with nothing after it reads the tracker.

## Day to day
- **The inbox** `inbox/waiting-on-user.md` holds everything waiting on you, tagged `[phone]` (answer in a line) or `[parsec]` (needs the screen: login, CAPTCHA, checking a form). Reply `3: yes, 5: use the second example`. A blocked page's URL is stored there; `/run unblock` reopens each one.
- **Away from the PC:** Remote Control sessions push "Jobs: …" notifications; reply from the phone app.
- **Night:** at about 22:00 type "night". It writes `inbox/lock.md` (the night flag the guard reads), works `NIGHT.md` or the queue, decides provisional calls and leaves `inbox/digest-<date>.md` for the morning.
- **Queue:** `applications/BATCH-PLAN.md` (your order from CLAUDE.md rule 11, e.g. closest deadlines first, then best fit). `python scripts/tracker.py` shows counts, limits, deadlines and errors.
- `/clear` when Claude suggests it (200k soft, 300k hard). Open Chrome only when you need it. Tell Claude when usage is near the limit.
- Update `answer-bank/facts.md` first when anything changes; it overrides older answers.

## Where things live
| Where | What |
|---|---|
| `applications/tracker.md` | One row per job: `found` → `scouted` → `drafted` → `ready` → `applied` (closed rows in `tracker-archive.md`) |
| `applications/jobs/<id>/` | posting, questions, fit, answers, cover letter, review, log |
| `applications/applied.xlsx` | Submitted applications, one sheet per track |
| `applications/contacts.md`, `outreach-drafts.md` | Outreach contacts and drafted notes |
| `answer-bank/` | Facts, stories, past answers, cover letters, outreach templates, interview notes (read its README first) |

## Troubleshooting
| Problem | Fix |
|---|---|
| "Browser extension is not connected" | Restart Chrome and Claude Code, then `/chrome` → Reconnect |
| Browser stops mid-form | A dialog may be blocking it; dismiss it and tell Claude to continue |
| Agent not found | Start `claude` inside the `job-pipeline` folder |
| Workday wants an account | Create it yourself, sign in, tell Claude to continue |
| Answers sound generic | Add a strong recent answer for that type to `answer-bank/past-answers.md` |
