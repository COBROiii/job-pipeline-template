---
name: find
description: Search graduate job boards for new roles in the user's categories and add them to the tracker. No drafting.
argument-hint: "[electronics | power | patent | consulting | building-services]"
disable-model-invocation: true
model: sonnet
effort: medium
---

Category (blank = electronics only, target 15 new roles; name another category to search it instead): `$ARGUMENTS`

**Gate first:** run `python scripts/tracker.py`. If its "Unstarted fit 65+" line says `not needed` (10 or more left), say so and stop, unless the user typed "find anyway".

If fewer than 15 electronics roles turn up across all sources and the watchlist, run the outreach fallback: take smaller electronics firms from the old tracker sheet (config/sources.md), find their careers pages and work emails on their own sites, and add them to `applications/contacts.md` with drafts per the outreach skill.

Follow the rules in `CLAUDE.md`. Run `git pull --rebase` first; if it conflicts, stop and tell the user. **Parallel agent:** if the user or CLAUDE.md says another agent is running, don't pull, commit or push: run `git fetch -q`, report any differences or likely conflicts (`git status -sb`, `git diff --stat HEAD origin/main | tail -n 5`), and ask the user.

1. **Known roles (cheap, no whole-file reads).** Build the list with one Bash call and pass it in the agent prompt:
   - `python scripts/tracker.py known` (id | company | role | link, active and archived rows).
   - `grep -niE 'skip|closed|lapse|duplicate' applications/BATCH-PLAN.md | cut -c1-160` for skip/closed notes.
   - `grep -m1 'Last /find:' applications/tracker.md` for the previous date. If it is today, also take the sources and watchlist companies already covered today from the user's request or today's line under "## /find follow-ups" in BATCH-PLAN.md.
2. Run `job-seeker` (`model: "sonnet"`): "Read config/sources.md first and open each source URL in Chrome (the user is signed in; pause if a sign-in or CAPTCHA appears). Search per config/criteria.md (titles and sources there; category: <category or all>). Known roles are below; don't re-read the whole tracker (Grep it only to check one company or link). Match on company first: a new role at a known company goes in with Notes 'same company as <id> (<status>)'; a near-duplicate (same firm, same city, similar title) is flagged, not added again. Add new rows with link, deadline, source, track and status `found`. LinkedIn first, read-only (CLAUDE.md rule 3), by URL as in config/sources.md ("LinkedIn by URL"), no clicks. For every source, end your summary with `<source>: ok (<n> listings read, <m> new)` or `<source>: not searched, <reason>`. Then the company careers pages (config/target-companies.md once its DRAFT mark has gone, else the criteria.md watchlist). Last /find: <date>. Already covered today, skip unless the user asked: <list or none>. Report known rows whose deadline has passed or whose posting now looks closed; don't edit them. <known roles + BATCH-PLAN notes>"
3. Append the agent's rows (it never edits the tracker, CLAUDE.md rule 9): `f=applications/tracker.md; [ -z "$(tail -c1 $f)" ] || echo >> $f; cat applications/find-staging.md >> $f && rm applications/find-staging.md`. Set the "Last /find:" line in the tracker header to today's date. If the agent returned `TARGETS CHECKED: <date>`, set the "Last full careers-page check" line in `config/target-companies.md` to that date. Add one line under "## /find follow-ups" in BATCH-PLAN.md: date, sources reachable, sources failed or needing sign-in.
4. End with a short table of the new roles: company · role · location · deadline · one-line fit guess. Flag anything closing within 14 days and every "same company as" / near-duplicate flag. Don't draft anything. Suggest `/evaluate <link>` for a proper score or `/draft` / `/apply` for the ones they wants.
5. **Lapsed or closed rows:** list the ones the agent reported (id · reason, e.g. deadline passed, posting gone from IP Careers) and ask the user which to mark. Set status `closed` with "closed <date>" in Notes only for the ones they approves.
6. **Never fail silently.** End with one line per source the agent could not search: `<source>: not searched, <reason>` (guard denial, sign-in wall, CAPTCHA, page won't load, no search URL). Add each to `inbox/waiting-on-user.md` (`[parsec]` for sign-in/CAPTCHA walls; a guard denial gets the denied action and its summary). A run that skipped LinkedIn must never read as "nothing new on LinkedIn". Update each source's "Last result" in `config/sources.md` as `ok (<n> listings, <m> new)` or `not searched, <reason>`. **Zero-listing check:** if a source returned 0 listings (not 0 new) now and its previous "Last result" also says 0 listings, flag it in the inbox as "possibly broken (layout change?)"; don't record it as nothing new.

7. **Upgrade ideas:** `grep -c '^- \[new\]' inbox/upgrade-inbox.md`; if N > 0, print one line: "N upgrade ideas waiting. Run /upgrade." Nothing runs automatically.

End: commit and push (`find: <n> new roles`), unless a parallel agent is running (see above), then "Mode done." (see CLAUDE.md rule 10 on /clear)
