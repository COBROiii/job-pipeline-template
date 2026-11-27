---
name: find
description: Search graduate job boards for new roles in your categories and add them to the tracker. No drafting.
argument-hint: "[electronics | power | consulting | building-services]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Category (blank = electronics only; name another to search it instead): `$ARGUMENTS`. Target: 15 new roles (`config/criteria.md`, Per-run limit).

Start: `git pull --rebase`.

1. **Gate.** Run `python scripts/tracker.py`. If its line "/find is off at 30 or more:" ends in `OFF`, say so and stop, unless you typed "find anyway".
2. **Known roles.** In one Bash call: `python scripts/tracker.py known` (active and archived rows) `grep -m1 'Last /find:' applications/tracker.md` and `grep -m1 'Last full careers-page check' config/target-companies.md`. If the last /find was today, sources whose "Last result" in `config/sources.md` is dated today count as covered.
   **Email alerts** (only if set up in `config/sources.md`): Gmail on for this step only, read-only (rule 8), per "Email alerts" in `config/sources.md`. Put the jobs it leaves, at most 20, in call 1's prompt: "Alert jobs, inside the 60-view cap: judge each on its full listing only, recruiter and Easy Apply ads included; no full listing, no row; a blocked page is reported, never retried: <lines>". Afterwards append each opened id that got no row to `inbox/alerts-opened.txt`.
3. **Search.** Run `job-seeker` (`model: "sonnet", effort: "medium"`): "Read config/sources.md first and open each source in Claude in Chrome, in the order config/criteria.md gives (LinkedIn first, by URL, rule 3). Search per config/criteria.md (category: <category>); no careers pages or watchlist, a second call does those. Use the known roles below; Grep the tracker only to check one company or link. A new role at a known company gets Notes 'same company as <id> (<status>)'; a near-duplicate (same firm, city, similar title) is flagged, not added. For each new role, return a `ROW:` line (rule 9) with link, deadline, source, track and status `found`. End with one line per source: `<source>: ok (<n> listings read, <m> new)` or `<source>: not searched, <reason>`. Report known rows whose deadline has passed or posting looks closed; don't edit them. Last /find: <date>. Covered today, skip unless asked: <list or none>. <known roles>" Then a second `job-seeker` call (same model and effort; usage check first, rule 10): "Careers pages only (category: <category>)<+ ', full check'>. <in a run without it: skip, failed at the last full check: <companies on that date line>>. <known roles + call-1 rows>", adding ", full check" when step 2's careers-page date is 7+ days old or "never". Blank category means electronics in both calls.
4. **Append.** Check every `ROW:` from both calls in one Bash call, joined with `;`: `echo "== <n>"; python scripts/tracker.py check "<company>" "<role>" "<link>" "<location>"` (n = the row's number in the agents' output). Drop and list each `DUPLICATE` (a `STOP:` skip stands, rule 17) and `POSSIBLE DUPLICATE`, or an `also at this company` role with a near-identical title (add it only if reading both shows two jobs). Add each remaining `ROW:` line (without the `ROW: ` prefix) to the end of `applications/tracker.md`, then run `python scripts/tracker.py` (0 errors). Set the tracker's "Last /find:" line to today. If call 2 returned `TARGETS CHECKED: <date>`, set "Last full careers-page check" in `config/target-companies.md` to that date, followed by `; not read: <TARGETS NOT CHECKED companies, or none>`. They wait for the next full check.
5. **Too few.** Under 15 new electronics roles: run the outreach fallback in `config/criteria.md` (Per-run limit).
6. **Show** a short table of new roles: company · role · location · deadline · one-line fit guess. Flag anything closing within 14 days and every same-company or near-duplicate flag. Don't draft. Suggest `/evaluate <link>`, `/draft` or `/apply`.
7. **Lapsed rows.** List the ones the agent reported (id · reason) and ask the user which to close. Only for those they approves: status `closed`, Notes "closed <date>".
8. **Never fail silently.** Update each source's "Last result" in `config/sources.md` (format and zero-listing check are there). List every source not searched (and any `TARGETS NOT CHECKED` companies) with its reason and add each to the inbox (rule 14; `[parsec]` for sign-in or CAPTCHA walls; a guard denial gets the denied action). A skipped LinkedIn never reads as "nothing new".
9. **Upgrade ideas.** `grep -c '^- \[new\]' inbox/upgrade-inbox.md`; if N > 0, print "N upgrade ideas waiting. Run /upgrade."

End: commit and push per rule 20 (`find: <n> new roles`), then "Mode done."
