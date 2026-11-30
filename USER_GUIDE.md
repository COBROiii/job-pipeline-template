# User guide

This folder is a job application assistant that runs inside **Claude Code**. You give it job links (or let it search for you); it reads each ad, scores how well you fit, drafts your answers in your own voice, has a reviewer check them, and fills the application form in Chrome. **It never submits anything.** It stops on the last page, shows you what it filled, and you click Submit yourself.

You don't need to code. You type commands like `/run` and answer Claude's questions in plain English, and you can reshape the whole pipeline the same way: just ask Claude (section 3). This guide starts from a computer with nothing installed and ends with the recommended daily workflow. For a one-page reference (every command, status and file) see [README.md](README.md); the rules Claude follows are in [CLAUDE.md](CLAUDE.md).

---

## Contents
1. [What you need](#1-what-you-need)
2. [Set up from scratch](#2-set-up-from-scratch)
3. [Make it yours (by prompting)](#3-make-it-yours-by-prompting)
4. [Check it works](#4-check-it-works)
5. [Your first application](#5-your-first-application)
6. [The recommended workflow: /run and /run ahead](#6-the-recommended-workflow-run-and-run-ahead)
7. [The commands in detail](#7-the-commands-in-detail)
8. [What Claude will and won't do](#8-what-claude-will-and-wont-do)
9. [Reading the scores](#9-reading-the-scores)
10. [Tips](#10-tips)
11. [Troubleshooting](#11-troubleshooting)
12. [Glossary](#12-glossary)

---

## 1. What you need

| | What | Why |
|---|---|---|
| Account | A paid **Claude plan** (Pro or Max; Max recommended for `/run`) | Claude Code runs on it |
| Account | A **GitHub** account | Your private copy of this repo |
| Install | **Git** (Windows: Git for Windows, which includes Git Bash) | Saving your work; the hooks run in Bash |
| Install | **Node.js** (LTS) | Runs the submit guard, which blocks Claude from clicking Submit |
| Install | **Python 3** | The tracker, answer-check and spreadsheet scripts |
| Install | **Claude Code** | Where you type the commands |
| Install | **Google Chrome** + the **Claude in Chrome** extension | Reading job sites and filling forms |
| Optional | Gmail and Notion connectors in Claude | `/outcome` and job alerts read Gmail; CV points and the interview log can live in Notion |

## 2. Set up from scratch

Do these once, in order. If a step fails, paste the error into Claude (claude.ai, or Claude Code once it's installed) and ask what to do.

**1. Install the tools.**
- **Windows:** install [Git for Windows](https://git-scm.com/download/win) (accept the defaults), [Node.js LTS](https://nodejs.org) and [Python 3](https://python.org/downloads) (tick **"Add python.exe to PATH"**). Then open **PowerShell**.
- **Mac:** open **Terminal** and run `xcode-select --install` (this gives you Git), then install [Node.js LTS](https://nodejs.org) and [Python 3](https://python.org/downloads).
- Check each one: `git --version`, `node --version`, `python --version` (Mac: `python3 --version`). Each should print a version number.

**2. Install Claude Code.** Follow https://code.claude.com/docs/en/setup (one command for your system). Check with `claude --version`.

**3. Get your own copy.** On this repo's GitHub page click **Use this template → Create a new repository** and set it to **Private**: it will hold your CV, transcript and every answer you write. Then:
```bash
git clone https://github.com/<your-username>/<your-repo>.git job-pipeline
cd job-pipeline
pip install -r requirements.txt
```
(Mac: `pip3`.) Using two computers? Clone on both: each session pulls at the start and pushes at the end.

**4. Sign in.** In that folder run `claude`, type `/login` and sign in with your **Claude account** (not an API key, or the browser tools won't work). Accept the prompt to trust the folder.

**5. Connect Chrome.** Install **Claude in Chrome** from the Chrome Web Store and sign in to it with the same Claude account. From now on start Claude Code with `claude --chrome`, then type `/chrome`: it should say **Enabled**. In your normal Chrome, sign in to LinkedIn and the job boards you use. Claude works inside your signed-in Chrome but never logs in for you.

**6. Optional connectors.** In Claude's settings, connect **Gmail** (read and draft only; Claude never sends) and **Notion** if you use them. They stay off except for the step that needs them.

## 3. Make it yours (by prompting)

**Customise as much as you can, and do it by asking Claude rather than editing files by hand.** Everything here is plain-English Markdown: the rules (`CLAUDE.md`), each command (`.claude/skills/`), each agent (`.claude/agents/`) and your data (`config/`, `answer-bank/`). Claude can read and change all of it, keeps the files consistent with each other, and tests what it changes (rule 19). The template is a starting point, not a finished product: the closer it fits your search, your voice and your habits, the better it works.

Start with: **"Interview me to fill in every TODO in CLAUDE.md, config/ and answer-bank/."** It asks a batch of questions at a time and writes your answers in. Then keep going, for example:
- "My tracks are software engineering, then data, then product. Update criteria.md, the evaluator's track points and CLAUDE.md to match."
- "Add Otta and Bright Network to my sources, after LinkedIn."
- "Here's my CV [paste]. Turn it into cv-points.md and three STAR stories in stories.md."
- "Here are four answers I wrote last year [paste]. Add the best to past-answers.md and describe my writing voice."
- "I'm in Manchester and won't relocate. Change the location scores."
- "My cover letters should be shorter and less formal. Change story-flow to match."
- "Also draft jobs scoring 65 or more" (only A-band, 75+, is drafted by default; rule 11 and `A_BAND` in `scripts/tracker.py`).
- After a mistake: "That answer invented a grade. Fix the rule so it can't happen again."

The files you'll shape most:

| File | What goes in it |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Your name, a few lines about you, your tracks in priority order, your queue order (rule 11) |
| [config/criteria.md](config/criteria.md) | What you're applying for, tracks, role-type tiers (which roles you want most), titles, locations, exclusions |
| [config/profile.md](config/profile.md) | Everything a form asks: contact details, right to work, education, diversity answers. Forms are filled from this without asking |
| [config/sources.md](config/sources.md), [config/target-companies.md](config/target-companies.md) | Where `/find` searches, careers pages to check directly, optional job-alert emails |
| [answer-bank/facts.md](answer-bank/facts.md) | **The source of truth.** Every date, grade, number and status, plus "Claims to avoid" |
| `answer-bank/stories.md`, `cv-points.md`, `past-answers.md` | Your stories, CV bullets and best past answers. The more real material, the more the drafts sound like you |
| `cv/` and [cv/SWAPS.md](cv/SWAPS.md) | Your CVs as `cv/technical/Your_Name_CV.pdf` and `cv/non-technical/Your_Name_CV_Other.pdf`, each with a `.md` text copy (ask Claude to make it), and which CV suits which track. Using your real name in the filenames? Ask Claude to update the paths everywhere |
| [scripts/check_answers.py](scripts/check_answers.py) | Claims that are no longer true (e.g. a job that has ended) in `STALE`, so they're caught automatically |
| `scripts/tracker.py` | `ENGINEERING`: the track IDs the queue works on (other tracks are skipped); `TIERS`: your role-type tiers, for `stats` |
| `applications/applied.xlsx` | One sheet per track, named after the track ID (Claude adds missing ones) |
| `.claude/skills/outcome/SKILL.md` | Your email address, for Gmail searches |

## 4. Check it works

Ask Claude **"Run the setup checks in section 4 of USER_GUIDE.md"**, or run them yourself:
- `/agents` lists **job-seeker, form-reader, form-filler, answer-writer, evaluator, outreach**.
- `python scripts/tracker.py` prints a summary with **0 errors**.
- `node .claude/hooks/test/submit-guard.next.test.js` says **all tests passed** (the submit guard is blocking Submit clicks).
- `/chrome` says **Enabled**.

## 5. Your first application

Walk one job you actually want through by hand. It shows you every step before you let `/run` do them in bulk.

1. **`/evaluate <link>`**: reads the ad and writes `applications/jobs/<id>/fit.md` with a score out of 100 and the reasons. Only A (75+) is drafted; anything lower is skipped and logged, not asked about.
2. **`/draft <link>`**: picks your CV, opens the form in Chrome and records every question (`questions.md`), researches the company, drafts each answer and a cover letter if needed (`answers.md`, `cover-letter.md`), then a reviewer scores them (`review.md`). Anything it can't back up from your answer bank is marked `[CHECK: …]` and asked of you; it never invents facts.
3. **Read `answers.md`.** Change anything that doesn't sound like you, or tell Claude what to change (and, if it's a pattern, ask it to update the rules so it doesn't happen again).
4. **`/apply <link>`**: checks the answers once more, fills the form in Chrome to the page before Submit, and uploads your CV (and the cover letter PDF, made from your template before the first fill). Then it shows you the tab, what it filled, what it assumed and what it left blank.
5. **Review the filled form in Chrome.** Claude asks **"Submit <Company> — <Role> now? (yes / no)"**. Say yes, then **click Submit yourself** in that tab. Tell Claude when it's sent; it records the application in the tracker and `applications/applied.xlsx`.

## 6. The recommended workflow: /run and /run ahead

Once your first application has gone through, let **`/run`** do the work, and spend your own time only on what needs you: answering questions, reviewing filled forms and clicking Submit.

**Every session.** Start Claude with `claude --chrome` in the folder. It pulls the latest from GitHub and shows what is waiting on you, grouped by what you have to do (sign-ins together, reviews together). The day's first session also runs `/outcome` to pick up rejections and assessments from Gmail.

**`/run` (the main chat).** Type `/run` and leave it going. It works through the queue (`python scripts/tracker.py queue`: closest deadlines first, then best fit), and for each job it scores fit, reads the form, drafts answers and a cover letter, has them reviewed (one revision at most), fills the form to the page before Submit, and asks you to review. It runs at most two background agents at once: one in Chrome, one drafting or reviewing. Anything that needs you goes into **`inbox/waiting-on-user.md`** as a numbered item, and `/run` moves on to the next job instead of waiting. It posts open items as one numbered batch; reply in one line, e.g. `3: yes, 5: use the second example, 7: skip`. Jobs you've just answered are resumed first.

**`/run ahead` (optional second chat).** When the queue is long and you have usage to spare, open a **second Claude Code window in the same folder** and type `/run ahead`. It takes the jobs from position 7 down the queue (or the job ids you give it) while the main `/run` works the top. The two chats stay out of each other's way:
- each claims a job in its `log.md` before touching it, and never touches the other's jobs or companies;
- each has its own Chrome tab group (up to 10 tabs each);
- only the main chat pulls and pushes; run-ahead commits only its own files;
- the daily limits count both chats; over 70% usage each runs one agent at a time, and at 90% run-ahead pauses;
- run-ahead asks only about its own jobs, in its own window, and submit questions are still one at a time.

Use it when there's a backlog and plenty of usage left; skip it on a Pro plan or a quiet week. When it ends, it releases its unfinished jobs back to the main chat.

**Inbox tags.** `[phone]` items can be answered from anywhere in a line. `[parsec]` items (named after the Parsec remote-desktop app) need your screen (a sign-in, a CAPTCHA, a page to check): at your computer, run **`/run unblock`** and Claude reopens each blocked page, one at a time.

**Submitting.** Each submit question is asked alone, one job at a time. Check the filled form in the tab Claude names, say yes, then **click Submit yourself**. Tell Claude when it's sent and it records the application.

**Context and usage.** Long chats get slow and costly. At about 200k tokens Claude finishes the current job, writes a short resume note to `inbox/resume.md` and suggests `/clear`: do it, then run the same command again. Everything lives in files, so nothing is lost. Over 80% of the 5-hour usage limit it runs one agent at a time; at 98% it saves everything and stops.

**A typical week.**

| When | What |
|---|---|
| Each session | Start, answer the batch, `/run` (plus `/run ahead` in a second window if there's a backlog) |
| At your computer | `/run unblock` for sign-ins and CAPTCHAs; review filled forms and submit |
| Once or twice a week | `/find` for new roles (it switches itself off while 30+ A-band jobs are waiting) |
| Weekly | `/outreach` for one or two companies you've applied to; `/upgrade` to apply the fixes noted during the week |
| After an interview invite | `/interview <company>` |

## 7. The commands in detail

| Command | What it does | You get |
|---|---|---|
| `/run` | The orchestrator (section 6): drafts, reviews and fills the queue with background agents; queues everything that needs you | Jobs moved along, inbox items |
| `/run ahead [ids]` | A second chat working further down the queue in parallel | More throughput |
| `/run prep` | Next 4 queued jobs, drafts only | Drafts to read |
| `/run unblock` | Opens each blocked page and waits for you to clear it | Jobs unblocked |
| `/find [track]` | Searches LinkedIn (read-only), the boards in `sources.md` and your target careers pages for new roles; skips anything already tracked | Up to ~15 new rows in `applications/tracker.md` |
| `/evaluate <link>` | Scores fit out of 100 against your criteria and CV | `fit.md`; blank = a report on the whole search |
| `/draft <link>` | Ad → CV pick → form read → research → answers (+ cover letter) → review, one revision at most | `questions.md`, `answers.md`, `review.md` |
| `/apply <link>` | Final checks → fills the form → you review once → submit question | A filled tab waiting for your click |
| `/outcome [company]` | Records a rejection, assessment or a LinkedIn Easy Apply you sent yourself; blank = checks Gmail | Tracker and spreadsheet updated |
| `/interview <company>` | Prep: what you already told them, company brief, values, CV deep dive, questions to ask. Add `practice` for a mock, `debrief <notes>` afterwards | `prep.md`, `interview-<date>.md` |
| `/outreach <company>` | Finds up to 3 people worth a short chat and drafts the messages; `discover` suggests firms with no posting | Drafts in `outreach.md`, people in `contacts.md` |
| `/upgrade` | Works through `inbox/upgrade-inbox.md` (pipeline fixes), at most weekly; adopts a change only if something else is removed | Proposed changes for your OK |

## 8. What Claude will and won't do

**Never, whatever you say in the moment:**
- Click Submit, Apply, Send or Easy Apply. A hook (`.claude/hooks/submit-guard.next.js`) blocks every submit-like click; if it blocks one, Claude stops and tells you.
- Log in, create accounts or solve CAPTCHAs. Those are queued for you.
- Click anything on LinkedIn beyond reading (no Apply, Save, Connect, Message, Follow). `/outreach` may only type a connection note into the invite box, which you send.
- Invent a fact. Everything traces to `answer-bank/` or your CV, or it's marked `[CHECK]` and asked.
- Send an email or message. It can create Gmail drafts; you send them.

**Without asking (listed at your review):** searching, scoring, drafting, filling routine form fields from `profile.md` and `facts.md`, obvious picks like a county dropdown.

**Asks first:** facts and declarations not on file, consents, which jobs to prep, anything involving an employer's AI policy (it quotes the policy to you), and every submit.

**Judgement calls:** reversible choices (phrasing, routine form picks, skipping a low-fit or closed job) are made and logged, then listed at your one review of that job. A fact that isn't on file stays `[CHECK: …]` and becomes one inbox question.

## 9. Reading the scores

- **Fit /100:** **A** 75+ is drafted; anything lower, or a Drop (excluded employer, wrong role type, ineligible), is skipped.
- **Answers** (reviewer, the evaluator's `chair`): after `check_answers.py` has checked counts and tags, the chair lists hard fails and up to 3 edits. One revision at most; then the form is filled.
- **Statuses:** `found` → `scouted` (ad and form read) → `drafted` → `ready` (form filled, waiting for you) → `applied` → `interview` / `rejected`. Side exits: `waiting` (needs you), `skipped`, `closed`.
- **Reply** column: what came back, so you can see later whether fit scores predicted results.

## 10. Tips

- **Feed the answer bank.** It's the biggest quality lever. When you write a good answer yourself, paste it into `answer-bank/past-answers.md`.
- **Update `facts.md` first** whenever anything changes (a grade, a job ending). It overrides older answers.
- **Keep the queue moving.** Nothing new is drafted while 5+ drafts are waiting on you; review them and the pipeline flows again.
- **Keep customising.** When Claude gets something wrong, say so; it logs a one-line fix in `inbox/upgrade-inbox.md` for `/upgrade`, or you can ask it to change the rule straight away.
- **Test after changes.** After editing a rule, skill or script, ask Claude to run it on a safe case (rule 19).

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| `claude`, `git`, `node` or `python` "not recognised" | Close and reopen the terminal; on Windows reinstall Python with "Add to PATH" ticked |
| "Browser extension is not connected" | Restart Chrome and Claude Code (`claude --chrome`), then `/chrome` → Reconnect |
| Browser stops mid-form | A dialog or cookie banner may be in the way; dismiss it and tell Claude to continue |
| "Submit guard could not run" | Node isn't installed or isn't on the PATH; install Node.js LTS and restart Claude Code |
| Agent not found | Start `claude` inside the `job-pipeline` folder |
| A site wants an account (e.g. Workday) | Create it and sign in yourself, then tell Claude to continue |
| Answers sound generic | Add stronger stories and past answers to `answer-bank/`; tell Claude which to use |
| `git pull` conflict at session start | Claude stops and tells you; ask it to show both sides. It never discards either |
| `tracker.py` shows errors | Ask Claude to fix the rows it names |

## 12. Glossary

- **Track:** one kind of job you're going for (e.g. `engineering`, `consulting`), set in `config/criteria.md`.
- **A-band:** fit 75+, the only jobs drafted.
- **Role-type tier:** how much you want a kind of role within your tracks (1 = most), from `config/criteria.md`.
- **Agent:** a helper Claude runs in the background for one job (finding, reading forms, drafting, reviewing, filling, outreach).
- **Chair / reviewer:** the evaluator's answer review, scored out of 100.
- **Pre-submit stop:** the last page of a form before Submit, where filling always stops.
- **`[CHECK: …]`:** a claim Claude couldn't trace to your files; never typed into a form until you confirm it.
- **Inbox:** `inbox/waiting-on-user.md`, the one list of everything waiting on you.
- **`[phone]` / `[parsec]`:** inbox tags: answerable in a line from your phone / needs you at a computer (via Parsec or in person).
