# Search criteria

Edit freely. The job-seeker reads this on every run, and the evaluator uses it to score fit.

## What I'm applying for
TODO, e.g. "Graduate roles and graduate schemes starting 2027 (I graduate summer 2027). Internships only if final-year students are eligible."

## Tracks (priority order)
A track is one kind of job you're going for. Give each a short lowercase ID; it's used in the tracker, for picking a CV (`cv/SWAPS.md`) and in the evaluator's fit score. One to four tracks works well.

| Track ID | Priority | Fit points (of 20) | Example titles | Example employers |
|---|---|---|---|---|
| TODO e.g. `engineering` | Main | 20 | TODO | TODO |
| TODO e.g. `consulting` | 2nd | 14 | TODO | TODO |
| TODO e.g. `fallback` | Fallback | 8 | TODO | TODO |

Strong-fit signals: TODO (skills, tools or topics in a posting that mean it suits you)

How each track's answers should lead: TODO (e.g. "engineering: technical depth; consulting: structured problem solving and commercial judgement")

## Role-type tiers
Within the queued tracks, which roles you want most. The evaluator scores tier 1 = 20, tier 2 = 14, tier 3 = 10, anything else = Drop; the job-seeker tags each row `tier <n>`; `tracker.py stats` reports replies by tier (mirror these in `TIERS` in `scripts/tracker.py`).
1. TODO e.g. "design engineer, hardware engineer"
2. TODO e.g. "test, validation, applications engineer"
3. TODO e.g. "adjacent roles you'd still take"

## Locations
List in order, with fit points out of 10.
1. TODO e.g. London — 10
2. TODO e.g. commutable from London — 8
3. TODO e.g. elsewhere in the UK — 5

## Career direction
TODO: where you want your career to go, so the evaluator can tell a step forward from a sideways move.

## Exclude
- Needs 2+ years' experience, a PhD, or "senior/lead/principal"
- Deadline already passed
- TODO: sectors, employers or role types you wouldn't take

## Search titles
- TODO, one line per track

## Sources
| Source | How to read it |
|---|---|
| TODO e.g. Gradcracker, Bright Network, TARGETjobs, Prospects, Indeed | WebSearch/WebFetch on the titles above |
| TODO e.g. a site you're signed in to | Via Chrome, using your own sign-in |
| Company career pages (Greenhouse/Lever/Workday) | The watchlist below |
| LinkedIn | **Manual only.** You search it yourself; the pipeline never does. |

## Company watchlist
Checked on every run, after the source searches: the job-seeker opens each careers page and adds any new matching role that isn't already in the tracker.

| Track | Companies |
|---|---|
| TODO | TODO |

## Per-run limit
Add at most 25 new jobs per run, best fits first.

## Top-priority shortlist (for the Opus-high answer pass, CLAUDE.md Model routing)
A-band jobs on this list get one high-effort revision before you review. TODO: add job IDs; while empty, high effort is never used.
