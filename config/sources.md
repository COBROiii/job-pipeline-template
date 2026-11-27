# Search sources

TODO: list the boards you search (one row each). Every source is read in **Claude in Chrome** with your own sign-ins, never plain WebFetch: many boards return 403/404 to fetches.

After each `/find`, update "Last result" for the sources used. Write `ok`, `not searched, <reason>` or `0 listings (run n of 2)`; never leave a skipped source looking like "nothing new". Two runs in a row with 0 listings (not 0 new) = "possibly broken": flag it.

| # | Source | URL to open | Sign-in | Notes | Last result |
|---|---|---|---|---|---|
| 1 | LinkedIn | Search URL, one per title (see "LinkedIn by URL" below) | You sign in | Navigate by URL, never click. Read every listing, Easy Apply or not. | |
| 2 | TODO: another board | TODO | TODO | TODO | |

## Email alerts (optional; main session, Gmail read-only)
Last result: never
1. Search `{from:linkedin.com <TODO: other job-alert senders>} newer_than:<days since the last /find, max 7>d`, summary view, all tabs.
2. LinkedIn alerts (not "application", "viewed" or saved-job subjects): `get_message`; the HTML overflows to a file, so run `python scripts/alerts.py <files>` and use only its lines. Never print a body. "NOT READ" lines go in the summary.
3. Other senders: use the subject and snippet only, never the body (alert links can carry a sign-in token: never open or save them). Find each on-track job by title and company search.
4. A line marked "flag, do not add" is listed for the user, not opened. Over 20 left: LinkedIn first, list the rest.

## Other lists
- Company careers pages: `config/target-companies.md`, else the watchlist in `criteria.md`. Open them in Chrome too (many are JavaScript pages that fetches can't read).

## LinkedIn by URL
The submit guard watches clicks, keys and scripts, not `navigate` / `get_page_text` / `read_page` / `find`, so LinkedIn is read by URL and no click is needed. One tab, `navigate` only.
1. **Search URL** per title in `criteria.md` (page 1 to 3 via `start=0`, `25`, `50`):
   `https://www.linkedin.com/jobs/search/?keywords=<title, %20 for spaces>&location=United%20Kingdom&f_E=1%2C2&f_TPR=r2592000&start=0`
   (`f_E=1,2` = Internship + Entry level; `f_TPR=r2592000` = past month; use `location=London%2C%20England%2C%20United%20Kingdom` for a London pass; never add `f_AL=true`). LinkedIn redirects to `/jobs/search-results/`; that is fine.
2. **Job ids:** the results text has titles and companies but no ids. One read-only script per results page returns them: `[...new Map([...document.querySelectorAll('[componentkey^="job-card-component-ref-"]')].map(e=>[e.getAttribute('componentkey').replace('job-card-component-ref-',''),e.innerText.split('
').filter(Boolean).slice(0,3).join(' / ')+(/Easy/.test(e.innerText)?' [EA]':'')])).entries()]`. Cards marked Applied or Viewed, and any company + title already in the tracker, are skipped without opening.
3. **Listing:** `navigate` to `https://www.linkedin.com/jobs/view/<id>/` and `get_page_text`. Easy Apply shows "Easy Apply" in the text; external shows "Apply" and "Responses managed off LinkedIn". Read the full description (the text includes it; if it ends in "… more", one click on a button whose summary says "Expands the job description" is fine).
4. **External:** `find` the "Apply" / "Apply on company website" link, read its `href` (`linkedin.com/safety/go/?url=<encoded employer link>`), decode the `url=` value by hand and `navigate` to it; if that fails, search the employer's careers site. Never click the Apply button. The employer link goes in the tracker.
5. **Pace and cap:** at most 60 `/jobs/view/` loads per run (night: 40), a 3 to 5 second wait between page loads (`computer` `wait`), results pages count as loads for pacing but not for the cap.
6. **Wall:** sign-in page, CAPTCHA, "unusual activity" or a "too many requests" page: stop LinkedIn for the run, write `LinkedIn: not searched, <reason>` (or `partly searched, stopped after <n> views`), and the caller adds a `[parsec]` inbox item.
7. **Practical notes (2026-11-15 test):** `javascript_exec` output cuts off near 1,000 characters, so print card ids in two halves (~13 cards, short fields). `find` returns refs without hrefs: run `find`, then `read_page` with that `ref_id` to get the `safety/go/?url=` href (the ref changes per page). Drop a trailing `/apply` from a decoded employer link to read the job page. An Adzuna or other aggregator href is not the employer: search the employer's careers site. The search URL redirects to `/jobs/search-results/` and drops `location` and `f_E` from the address bar; results still load, but the entry-level filter was not confirmed (senior roles appeared), so rely on the exclusions.
