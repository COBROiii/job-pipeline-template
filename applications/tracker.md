# Application tracker

Last /find: never

Statuses: `found` → `scouted` → `drafted` → `ready` (form filled to the last page before Submit, waiting for your review) → `applied`. Side exits: `skipped`, `closed` (posting gone or deadline passed), `waiting` (blocked on you: Notes say `waiting: #<n> <reason> (was <status>)`).
After `applied`: `interview` (set by `/interview`), `rejected` (via `/outcome`, reason in the job's log.md and applied.xlsx). Counts, limits, deadlines and errors: `python scripts/tracker.py` (sessions run it instead of reading this file). `skipped`, `closed` and `rejected` rows move to `tracker-archive.md`; Notes stay under 200 characters (history goes in `log.md`).

- **Fit**: the job-seeker's first guess (A/B/C), replaced by the evaluator's score, e.g. `81 A`.
- **Reply**: what came back after submitting: `none`, or `assessment|interview|rejected <date>` joined by `; ` (e.g. `assessment 2026-10-29; rejected 2026-11-03`); `—` before submission. Set by `/outcome` and `/interview`.
- **Answers**: the evaluator's answer score and verdict, e.g. `84 submit`, `68 revise`, `40 skip`.

Applications submitted: 0
Answer-bank coverage (tagged answers): motivation 0 · why-company 0 · teamwork 0 · technical-project 0 · failure 0. At 2+ each, /run lite is ready.

Job ID format: `company-role` in lowercase with hyphens, e.g. `acme-graduate-engineer`.

| ID | Company | Role | Track | Location | Source | Link | Deadline | Fit | Status | CV | Answers | Reply | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
