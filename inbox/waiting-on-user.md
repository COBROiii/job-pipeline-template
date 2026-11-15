# Waiting on you

The one queue of everything only you can do (CLAUDE.md rule 14). Only the main session edits this file; agents report blockers back and never write here. Every session starts by reading it.

**How to answer:** reply with numbers, one line each, e.g. `3: yes, 5: use the second example`. Any subset, any order. For a "Decided" item, reply `ok` or `undo`.

**Line format** (grouped by job, deadline first):
`#<n> · <job id> · <Company — Role> · need: <review | login | captcha | fit-call | fact | submit | error | other> · do: <the one thing you do> · url: <page to open> · unblocks: <step> · added <date> · P<0-3> · [phone|parsec]`
- **Store the URL, never a tab id.** `/run unblock` opens it fresh.
- P0 = closes within 72 hours · P1 = closes within 7 days, or a submit · P2 = fit 75+, or closes within 14 days · P3 = the rest.
- `submit` items are always asked alone, word for word: "Submit <Company> — <Role> now? (yes / no) — tracker: not yet applied". A batched "3: yes" never submits anything (rule 1).
- On an answer: move the item to Answered with your words verbatim, the date and where it was saved, then resume that job.

## Decided, please review
_None._

## Open
_None._

## Answered
_None._
