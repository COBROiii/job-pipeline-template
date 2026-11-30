---
name: find
description: Search LinkedIn, graduate boards and careers pages for new roles in the queued tracks, add them to the tracker and score them in one batch. No drafting.
argument-hint: "(no argument; the queued tracks in config/criteria.md)"
disable-model-invocation: true
model: sonnet
effort: medium
---

Electronics only (`config/criteria.md`). Target: 15 new roles (Per-run limit).

Start: `git pull --rebase`.

1. **Gate.** Run `python scripts/tracker.py`. If its line "/find is off at 30 or more:" ends in `OFF`, say so and stop, unless you typed "find anyway".
2. **Known roles.** In one Bash call: `python scripts/tracker.py known --compact` (company | short title, active and archived), `grep -m1 'Last /find:' applications/tracker.md` and `grep -m1 'Last full careers-page check' config/target-companies.md`. If the last /find was today, sources whose "Last result" in `config/sources.md` is dated today count as covered.
   **Email alerts:** Gmail on for this step only, read-only (rule 8), per "Email alerts" in `config/sources.md`. Put the jobs it leaves, at most 20, in call 1's prompt: "Alert jobs, inside the 60-view cap: judge each on its full listing only; no full listing, no row; a blocked page is reported, never retried: <lines>". Afterwards append each opened id that got no row to `inbox/alerts-opened.txt`.
3. **Search, two calls** (usage check first). They run in parallel, each in its own tab group ("act only on tab ids you create this run"), only when no other Chrome agent is running in this chat, no run-ahead chat is active (no `scope: run-ahead` line in `inbox/lock.md`) and the 5-hour meter is under 80% (rule 10); otherwise one after the other, LinkedIn first. This is the one exception to the Chrome lane's one-at-a-time (`.claude/skills/run/SKILL.md` Lanes):
   - **Call 1, LinkedIn only:** `job-seeker` (`model: "sonnet", effort: "medium"`): "LinkedIn only, per 'LinkedIn by URL' in config/sources.md (rule 3): the salary pass, the preferences list, then every search title in config/criteria.md, page 1 of every title before any page 2. Use the known roles below. Return ROW: lines and the LinkedIn status line. Last /find: <date>. <alert jobs> <known roles>"
   - **Call 2, boards and careers pages:** `job-seeker` (same model and effort): "Boards and careers pages: every non-LinkedIn source in config/sources.md, in its order, then the criteria.md watchlist<+ ', full check'>. No LinkedIn. <in a run without full check: skip, failed at the last full check: <companies on that date line>>. Covered today, skip: <list or none>. <known roles>", adding ", full check" when step 2's careers-page date is 7+ days old or "never".
4. **Append.** Check every `ROW:` from both calls in one Bash call, joined with `;`: `echo "== <n>"; python scripts/tracker.py check "<company>" "<role>" "<link>" "<location>"`. Drop and list each `DUPLICATE` (a `STOP:` skip stands, rule 17) and `POSSIBLE DUPLICATE`, or an `also at this company` role with a near-identical title (add it only if reading both shows two jobs). Add each remaining row to the end of `applications/tracker.md`. Set "Last /find:" to today. If call 2 returned `TARGETS CHECKED: <date>`, set "Last full careers-page check" in `config/target-companies.md` to that date, followed by `; not read: <TARGETS NOT CHECKED companies, or none>`.
5. **Score, one batch.** One `evaluator` launch (`model: "sonnet", effort: "medium"`): "fit <every new id>". Any `RESCORE:` ids (70–74) get one more launch together (`model: "opus", effort: "medium"`): "fit <ids>, re-score". Apply the `TRACKER:` lines: A rows stay `found` and enter the queue; `Status=skipped` rows move to `tracker-archive.md` (rule 9). `python scripts/tracker.py` (0 errors).
6. **Lapsed rows.** For each `LAPSED:` line (hard evidence only): status `closed`, Notes "closed <date>: <evidence>", move to the archive, list them. No question.
7. **Too few.** Under 15 new A rows: suggest `/outreach discover` (Per-run limit).
8. **Show** a short table of new A rows: company · role · location · deadline · fit · the 1–2 posting lines that make it a fit (rule 11). Flag anything closing within 14 days and every same-company or near-duplicate flag. Don't draft.
9. **Never fail silently.** Update each source's "Last result" in `config/sources.md` (format and zero-listing check are there). List every source not searched (and any `TARGETS NOT CHECKED` companies) with its reason and add each to the inbox (rule 14; `[parsec]` for sign-in or CAPTCHA walls; a guard denial gets the denied action). A skipped LinkedIn never reads as "nothing new".
10. **Upgrade ideas.** `grep -c '^- \[new\]' inbox/upgrade-inbox.md`; if N > 0, print "N upgrade ideas waiting. Run /upgrade."

End: commit and push per rule 20 (`find: <n> new roles, <a> A-band`), then "Mode done."
