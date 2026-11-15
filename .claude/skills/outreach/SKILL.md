---
name: outreach
description: Find 2–3 people at a company and draft messages asking for a quick chat, for the user to send themselves. Also logs replies and calls, and drafts follow-ups and the post-call thank-you.
argument-hint: "<company or job id> [...] | sent|replied|call <name> [notes] | (blank: suggest companies and list follow-ups due)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Input: `$ARGUMENTS`

Follow `CLAUDE.md` and the rules below. Run `git pull --rebase` first. Read `answer-bank/outreach.md` and `applications/contacts.md`.

## Blank: what's next
- **Follow-ups due:** rows `accepted` or `sent` (email) with "Follow-up due" today or earlier → draft the one follow-up (template 5) in the job's `outreach.md`.
- **Suggest companies:** outreach order is not the job queue (rule 11 is for applying). Rank companies with no contacts yet: (1) already applied (status `applied`), (2) highest fit, patent law goes last for now, after every engineering company whatever its fit. Deadlines don't set the order. Skip `rejected` rows. Show company · role · deadline · fit · applied or not, and suggest up to 4 for this week (about 10 people). Ask which to run.

## Company or job ID: find people and draft
1. Check the weekly budget: count rows in `contacts.md` with status `drafted` or `sent` dated in the last 7 days. Over 10, say so and ask before carrying on.
2. Run `outreach` agents (model sonnet, effort medium), **one at a time** (one Chrome window, LinkedIn at a human pace): "Find 2–3 people at <company> for <job id / role> and draft messages per answer-bank/outreach.md."
3. Show the user each person (name · title · why) with the connection note and its character count, linking the drafts file. Point out any `guessed, unverified` email.
4. The user sends them themselves. Never click Connect or Message, and never send email for them. If they asks for Gmail drafts, turn the Gmail connector on for that step, create drafts only (never send), then turn it off (rule 8).

## sent / accepted / replied / call <name> [notes]
Update that person's row: status, date in "Sent", and "Follow-up due" = sent + 7 days (for `accepted`, accepted + 7 days). Drafts on demand:
- `accepted` → the full message (template 2), if not already drafted.
- `call <name> <notes>` → status `call done`, notes in the row, and the thank-you (template 6), using one specific thing from their notes. Include the referral ask only if the user says the call went well. Add anything learned about the company to the job's `posting.md` under "## From <name> (call, <date>)" so drafts and interviews can use it.
- `referred` → note it in the tracker row's Notes for that job as well.

End: commit and push (`outreach: <summary>`), then "Mode done."

## Standing rules (moved from CLAUDE.md, 2026-11-09)
23. **Outreach:** `/outreach` finds 2–3 people per company: the user's own network first, then people already doing the role (Alumni of the user's university, recent grads), then engineers and recruiters at about 2:1; small companies by email first, large by LinkedIn, and drafts messages from `answer-bank/outreach.md`. **the user sends every message themselves**; Claude never clicks Connect, Message or Follow and never sends email. The first message mentions the role and asks for a quick chat; a referral is asked for only after a call. One follow-up at most. About 10 new people a week. Work emails only: use a pattern shown on the company's own site, or mark a guess as unverified; no email-finder sites or personal contact details. Log everyone in `applications/contacts.md`.

29. **Email sign-offs:** end every email draft with "Kind regards," and "the user" only. Never add a phone number or LinkedIn URL unless they explicitly says so. Attach the CV / cover-letter PDF to Gmail drafts via Chrome (the draft tool can't attach files).
