# Run ahead (`/run ahead [job ids]`)

A second `/run` chat beside the main one, in the same checkout. SKILL.md applies except below. For rule 9 both chats are "the main session", each only for its own jobs.

**Claims (both chats).** Each chat logs `- <date>: claimed by <main|run-ahead> chat` in a job's `log.md` and commits it before any step. A claim stands until `released by <chat>: <next step>` or the job leaves the queue, whatever its date. Never touch a job, or a company (rule 17), the other chat has claimed. **Scope is the main chat's call.** Default split of the day's 10 jobs (rule 10): the main chat takes queue positions 1–5, run-ahead takes 10 down to 6, working backwards, so the two never meet. At start run-ahead runs `python scripts/tracker.py queue 10`, takes positions 10–6 (or the ids given), drops any already claimed, and writes its list as one line in `inbox/lock.md`: `scope: run-ahead <ids> <time>`. The main chat approves by leaving it; it may replace the line with other ids. Fewer than 6 jobs queued, or an empty list: write `scope: run-ahead asks <time>`, tell the user "Run-ahead has no jobs: tell the main chat to release some", and wait; start only on the ids the main chat then writes. The list is fixed for the day; jobs that later move into 6–10 aren't taken.

**Git in one checkout.** Run-ahead never pulls or pushes (the files are already on disk; the main chat syncs per rule 20). Re-read a row right before editing it, edit only your own rows, and commit at once with `git commit -m "<msg>" -- <paths>` so the other chat's staged or half-written files stay out. Inbox ids from `python scripts/tracker.py next-id`, committed at once. The sync hooks skip pull/autostash while any file is uncommitted, so either chat may start or end at any time.

**Shared limits.** Rule 10's daily caps (10 jobs moved, 5 drafts) count both chats' `log.md` lines. Usage, both chats on one meter: check before every launch; 5-hour over 70%: one agent per chat; at 90%: run-ahead pauses (let its agent finish, save state, "Run-ahead paused at <n>%"); the main chat keeps the SKILL.md Stop rules. Log `usage <5h>%/<weekly>%` with each claim and each job's last line that day.

**Locks** in `inbox/lock.md` (gitignored), one line each, deleted by the owner when done: `flowcv: <chat> <job> <time>` (the one FlowCV letter: hold it through the user's login and until the PDF, moved by its exact filename, is in the job folder) and `xlsx: <chat> <time>` (applied.xlsx in `/apply` step 8). A line held by the other chat → do other work. A line left by a chat that has ended may be deleted.

**Chrome.** Each chat its own tab group, at most 10 tabs (rule 15 split); every Chrome agent prompt says "act only on tab ids you create this run".

**User.** Run-ahead skips the session-start batch, `/find`, `/outcome` and Prep. It asks only about its own jobs, in its own chat, and makes judgement calls only on its own jobs (rule 18); the main chat's batch tags run-ahead items "(run-ahead)" and only records their answers to them. Submit questions stay one at a time (rule 1). The 200k resume goes to `inbox/resume-ahead.md`.

**End:** Summary, `released` lines for unfinished jobs, delete your lock lines, commit (`-- <paths>`); the main chat pushes.
