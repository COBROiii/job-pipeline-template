---
name: find
description: Search graduate job boards for new roles in your categories and add them to the tracker. No drafting.
argument-hint: "[electronics | power | patent | consulting | building-services]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Category (blank = electronics only; name another to search it instead): `$ARGUMENTS`. Target: 15 new roles (`config/criteria.md`, Per-run limit).

Start: `git pull --rebase`.

1. **Gate.** Run `python scripts/tracker.py`. If its line "/find is off at 30 or more:" ends in `OFF`, say so and stop, unless you typed "find anyway".
2. **Known roles.** In one Bash call: `python scripts/tracker.py known` (active and archived rows) and `grep -m1 'Last /find:' applications/tracker.md`. If the last /find was today, sources whose "Last result" in `config/sources.md` is dated today count as covered.
3. **Search.** Run `job-seeker` (`model: "sonnet", effort: "medium"`): "Read config/sources.md first and open each source in Claude in Chrome, in the order config/criteria.md gives (LinkedIn first, by URL, rule 3). Search per config/criteria.md (category: <category>). Use the known roles below; Grep the tracker only to check one company or link. A new role at a known company gets Notes 'same company as <id> (<status>)'; a near-duplicate (same firm, city, similar title) is flagged, not added. For each new role, run `python scripts/tracker.py check` and, if no match, return a `ROW:` line (rule 9) with link, deadline, source, track and status `found`. End with one line per source: `<source>: ok (<n> listings read, <m> new)` or `<source>: not searched, <reason>`. Then check the careers pages in config/target-companies.md. Report known rows whose deadline has passed or posting looks closed; don't edit them. Last /find: <date>. Covered today, skip unless asked: <list or none>. <known roles>"
4. **Append.** Add each `ROW:` line (without the `ROW: ` prefix) to the end of `applications/tracker.md`, then run `python scripts/tracker.py` (0 errors). Set the tracker's "Last /find:" line to today. If the agent returned `TARGETS CHECKED: <date>`, set "Last full careers-page check" in `config/target-companies.md` to that date.
5. **Too few.** Under 15 new electronics roles: run the outreach fallback in `config/criteria.md` (Per-run limit).
6. **Show** a short table of new roles: company · role · location · deadline · one-line fit guess. Flag anything closing within 14 days and every same-company or near-duplicate flag. Don't draft. Suggest `/evaluate <link>`, `/draft` or `/apply`.
7. **Lapsed rows.** List the ones the agent reported (id · reason) and ask the user which to close. Only for those they approves: status `closed`, Notes "closed <date>".
8. **Never fail silently.** Update each source's "Last result" in `config/sources.md` (format and zero-listing check are there). List every source not searched with its reason and add each to the inbox (rule 14; `[parsec]` for sign-in or CAPTCHA walls; a guard denial gets the denied action). A skipped LinkedIn never reads as "nothing new".
9. **Upgrade ideas.** `grep -c '^- \[new\]' inbox/upgrade-inbox.md`; if N > 0, print "N upgrade ideas waiting. Run /upgrade."

End: commit and push per rule 20 (`find: <n> new roles`), then "Mode done."
