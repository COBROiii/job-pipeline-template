# User guide

This folder is a job application assistant that runs inside **Claude Code**. You give it job links (or let it search for you); it reads each ad, scores how well you fit, drafts your answers in your own voice, has a reviewer check them, and fills the application form in Chrome. **It never submits anything.** It stops on the last page, shows you what it filled, and you click Submit yourself.

You don't need to code. You type commands like `/draft <link>` and answer Claude's questions in plain English. This guide takes you from a fresh copy to your first application, then covers the daily routine. For a one-page reference (every command, status and file) see [README.md](README.md); the rules Claude follows are in [CLAUDE.md](CLAUDE.md).

---

## Contents
1. [What you need](#1-what-you-need)
2. [Get your own copy](#2-get-your-own-copy)
3. [Make it yours](#3-make-it-yours)
4. [Check it works](#4-check-it-works)
5. [Your first application](#5-your-first-application)
6. [The daily routine](#6-the-daily-routine)
7. [The commands in detail](#7-the-commands-in-detail)
8. [What Claude will and won't do](#8-what-claude-will-and-wont-do)
9. [Reading the scores](#9-reading-the-scores)
10. [Tips](#10-tips)
11. [Troubleshooting](#11-troubleshooting)
12. [Glossary](#12-glossary)

---

## 1. What you need

| Tool | Why | Get it |
|---|---|---|
| A paid Claude plan (Pro or Max) | Claude Code runs on it; Max gives far more room for long runs | claude.ai |
| **Claude Code** | Where you type the commands | https://code.claude.com/docs/en/setup |
| **Google Chrome** + **Claude in Chrome** extension | Reading job sites and filling forms | Chrome Web Store |
| **Git** (on Windows: Git for Windows, which includes Git Bash) | Saving your work to GitHub; the hooks run in Bash | https://git-scm.com |
| **Node.js** | Runs the submit guard, the hook that blocks Claude from clicking Submit | https://nodejs.org |
| **Python 3** | The tracker and answer-check scripts, and the applied-jobs spreadsheet | https://python.org |
| A **GitHub** account | A private copy of this repo | github.com |

Optional connectors (turn them on in Claude only when a step needs them): **Gmail** (`/outcome` reads rejections; `/find` can read job-alert emails), **Notion** (CV points page, interview log).

## 2. Get your own copy

1. On GitHub, click **Use this template** (or fork). **Make your copy private:** it will hold your CV, transcript and every answer you write.
2. Clone it:
   ```bash
   git clone https://github.com/<your-username>/job-pipeline.git
   cd job-pipeline
   pip install -r requirements.txt
   ```
3. Start Claude Code in that folder with `claude`, then type `/login` and sign in with your Claude account (not an API key, or the browser tools won't work).
4. Using two computers? Clone on both. Each session pulls at the start and pushes at the end, so they stay in step.

## 3. Make it yours

Every file you need to fill in has `TODO` markers. The quickest way: start Claude and say **"Interview me to fill in every TODO in CLAUDE.md, config/ and answer-bank/."** It asks questions and writes your answers in.

Fill these, in this order:

| File | What goes in it |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Your name, two or three lines about you, your tracks in priority order, the B-band pause if you want it (rule 11) |
| [config/criteria.md](config/criteria.md) | What you're applying for, your tracks (short IDs like `engineering`), titles, locations, exclusions |
| [config/profile.md](config/profile.md) | Everything a form asks: contact details, right to work, education, diversity answers. Claude fills forms from this without asking |
| [config/sources.md](config/sources.md) | Where `/find` searches (LinkedIn first, then graduate boards). Optional: job-alert emails |
| [config/target-companies.md](config/target-companies.md) | Careers pages to check directly |
| [answer-bank/facts.md](answer-bank/facts.md) | **The source of truth.** Every date, grade, number and status. Add a "Claims to avoid" list for anything no longer true |
| `answer-bank/stories.md`, `cv-points.md`, `past-answers.md` | Your STAR stories, CV bullets and your best past answers. The more real material here, the more the drafts sound like you |
| `cv/` | Your CVs as PDF plus a `.md` copy; [cv/SWAPS.md](cv/SWAPS.md) says which CV suits which track |
| [scripts/check_answers.py](scripts/check_answers.py) | Optional: add stale claims to `STALE` (e.g. a job that has ended) so they're caught automatically |

Then install **Claude in Chrome**, sign in to LinkedIn and the job boards you use (in your normal Chrome), and start Claude with `claude --chrome` whenever forms need reading or filling. `/chrome` should say Enabled.

## 4. Check it works

Run these once:
- `/agents` lists **job-seeker, form-reader, form-filler, answer-optimiser, evaluator, outreach**.
- `python scripts/tracker.py` prints a summary with **0 errors**.
- `node .claude/hooks/test/submit-guard.next.test.js` passes (this proves the submit guard is blocking Submit clicks).
- `/evaluate` with nothing after it reads the tracker and writes a short report.

## 5. Your first application

Pick one job you actually want and walk it through by hand. This shows you every step before you let `/run` do them in bulk.

1. **`/evaluate <link>`**: reads the ad and writes `applications/jobs/<id>/fit.md` with a score out of 100 and the reasons. A (75+) is worth a full application; B (60–74) is a maybe; below 60 Claude warns you and you decide.
2. **`/draft <link>`**: picks your CV, opens the form in Chrome and records every question (`questions.md`), researches the company, drafts each answer and a cover letter if needed (`answers.md`, `cover-letter.md`), then a reviewer scores them (`review.md`). Anything it can't back up from your answer bank is marked `[CHECK: …]` and asked of you; it never invents facts.
3. **Read `answers.md`.** Change anything that doesn't sound like you, or tell Claude what to change.
4. **`/apply <link>`**: checks the answers once more, fills the form in Chrome to the page before Submit, and uploads your CV (and the cover letter PDF). Then it shows you the tab, what it filled, what it assumed and what it left blank.
5. **Review the filled form in Chrome.** Claude asks **"Submit <Company> — <Role> now? (yes / no)"**. Say yes, then **click Submit yourself** in that tab. Tell Claude when it's sent; it records the application in the tracker and `applications/applied.xlsx`.

## 6. The daily routine

Once you trust the steps, let `/run` do most of the work.

**Start of session.** Claude pulls the latest from GitHub and shows what is waiting on you, grouped by what you have to do (all sign-ins together, all reviews together). The first session of the day also runs `/outcome` to pick up rejections and assessments from Gmail.

**`/run`** works through the queue (`python scripts/tracker.py queue`: closest deadlines first, then best fit). For each job it drafts, reviews and fills in the background. Anything that needs you (a sign-in, a missing fact, a judgement call) goes into **`inbox/waiting-on-user.md`** as a numbered item and Claude moves on to the next job instead of waiting.

**Answering the inbox.** Reply in one line: `3: yes, 5: use the second example, 7: skip`. Items are tagged:
- `[phone]`: answerable from anywhere in a line.
- `[parsec]`: needs your screen (a sign-in, a CAPTCHA, a page to check). Run **`/run unblock`** at your computer and Claude reopens each blocked page for you, one at a time.

**Submitting.** Submit questions are always asked one job at a time, never in a batch. After your yes, you click Submit in the tab Claude names.

**Ending.** Each command commits and pushes its own files. When Claude suggests `/clear` (long sessions get slow and expensive), do it; everything is saved in files and the next command picks up where you left off.

**Weekly.** `/find` for new jobs (it switches itself off while 30+ A-band jobs are waiting), `/outreach` for one or two target companies, `/upgrade` to apply the pipeline fixes noted during the week.

## 7. The commands in detail

| Command | What it does | You get |
|---|---|---|
| `/find [track]` | Searches LinkedIn (read-only), the boards in `sources.md` and your target careers pages for new roles; skips anything already in the tracker | Up to ~15 new rows in `applications/tracker.md` |
| `/evaluate <link>` | Scores fit out of 100 against your criteria and CV | `fit.md`; blank argument = a report on the whole search |
| `/draft <link>` | Ad → CV pick → form read → research → answers (+ cover letter) → reviewer score, one revision at most | `questions.md`, `answers.md`, `review.md` |
| `/apply <link>` | Final checks → fills the form → you review once → submit question | A filled tab waiting for your click |
| `/run` | Does the above for the queue with background agents; queues everything that needs you | Jobs moved along, inbox items |
| `/run prep` | Next 4 queued jobs, drafts only | Drafts to read |
| `/run lite <links>` | Lighter route for B-band jobs | Shorter drafts |
| `/run unblock` | Opens each blocked page and waits for you to clear it | Jobs unblocked |
| `/run ahead` | A second chat working further down the queue in parallel | More throughput |
| `/outcome [company]` | Records a rejection, assessment or a LinkedIn Easy Apply you sent yourself; blank = checks Gmail | Tracker and spreadsheet updated |
| `/interview <company>` | Interview prep: what you already told them, company brief, values, CV deep dive, questions to ask. Add `practice` for a mock, `debrief <notes>` afterwards | `prep.md`, `interview-<date>.md` |
| `/outreach <company>` | Finds up to 3 people worth a short chat and drafts the messages; `discover` suggests firms with no posting | Drafts in `outreach.md`, people in `contacts.md` |
| `/upgrade` | Works through `inbox/upgrade-inbox.md` (pipeline fixes), at most weekly, and only adopts a change if something else is removed | Proposed changes for your OK |

## 8. What Claude will and won't do

**Never, whatever you say in the moment:**
- Click Submit, Apply, Send or Easy Apply. A hook (`.claude/hooks/submit-guard.next.js`) blocks every submit-like click; if it blocks one, Claude stops and tells you.
- Log in, create accounts or solve CAPTCHAs. Those are queued for you.
- Click anything on LinkedIn beyond reading (no Apply, Save, Connect, Message, Follow). `/outreach` may only type a connection note into the invite box, which you send.
- Invent a fact. Everything traces to `answer-bank/` or your CV, or it's marked `[CHECK]` and asked.
- Send an email or message. It can create Gmail drafts; you send them.

**Without asking (and lists them at your review):** searching, scoring, drafting, filling routine form fields from `profile.md` and `facts.md`, obvious picks like a county dropdown.

**Asks first:** facts and declarations not on file, consents, which jobs to prep, anything involving an employer's AI policy (it quotes the policy to you), and every submit.

**Decided while you were away:** low-stakes judgement calls (e.g. a borderline fit score) are made after 2 hours with no reply and listed under "Decided, please review" in the inbox with how to undo them. A reviewer re-checks them before any form is filled.

## 9. Reading the scores

- **Fit /100:** **A** 75+ · **B** 60–74 · **C** 40–59 · **Drop** under 40 or ineligible.
- **Answers /100** (reviewer): `submit` 80+ with no hard fails · `revise` 60–79 or any hard fail · `skip` under 60. Applications below 80 are flagged plainly at your review.
- **Statuses:** `found` → `scouted` (ad and form read) → `drafted` → `ready` (form filled, waiting for you) → `applied` → `interview` / `rejected`. Side exits: `waiting` (needs you), `skipped`, `closed`.
- **Reply** column: what came back, so you can see later whether fit scores predicted results.

## 10. Tips

- **Feed the answer bank.** The single biggest quality lever. When you write a good answer yourself, paste it into `answer-bank/past-answers.md`.
- **Update `facts.md` first** whenever anything changes (a grade, a job ending). It overrides older answers.
- **Keep the queue short.** Nothing new is drafted while 5+ drafts are waiting on you; review them and the pipeline flows again.
- **Watch your usage.** Over 80% of the 5-hour limit, Claude runs one agent at a time; at 98% it saves everything and stops.
- **Note mistakes.** When Claude gets something wrong, say so; it logs a one-line fix in `inbox/upgrade-inbox.md` for `/upgrade`.
- **Test after changes.** If you edit a rule, skill or script, ask Claude to run it on a safe case (rule 19).

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| "Browser extension is not connected" | Restart Chrome and Claude Code, then `/chrome` → Reconnect |
| Browser stops mid-form | A dialog or cookie banner may be in the way; dismiss it and tell Claude to continue |
| "Submit guard could not run" | Node isn't installed or isn't on the PATH; install Node.js and restart Claude Code |
| Agent not found | Start `claude` inside the `job-pipeline` folder |
| A site wants an account (e.g. Workday) | Create it and sign in yourself, then tell Claude to continue |
| Answers sound generic | Add stronger stories and past answers to `answer-bank/`; tell Claude which ones to use |
| `git pull` conflict at session start | Claude stops and tells you; resolve it (or ask Claude to show both sides). It never discards either side |
| `tracker.py` shows errors | Ask Claude to fix the rows it names; nothing else runs cleanly until it shows 0 errors |

## 12. Glossary

- **Track:** one kind of job you're going for (e.g. `engineering`, `consulting`), set in `config/criteria.md`.
- **A-band / B-band:** fit 75+ / 60–74.
- **Agent:** a helper Claude runs in the background for one job (finding, reading forms, drafting, reviewing, filling, outreach).
- **Chair / reviewer:** the evaluator's answer review, scored out of 100.
- **Pre-submit stop:** the last page of a form before Submit, where filling always stops.
- **`[CHECK: …]`:** a claim Claude couldn't trace to your files; never typed into a form until you confirm it.
- **`[UNCONFIRMED]`:** a gap Claude filled from what your bank already says; also never typed until you confirm.
- **Inbox:** `inbox/waiting-on-user.md`, the one list of everything waiting on you.
