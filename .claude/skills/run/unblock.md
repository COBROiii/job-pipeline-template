# Unblock mode (`/run unblock`): clear the inbox in one sitting at the PC
Aim: 10 items in 30 minutes. The user is at the screen, so ask one item at a time (the one exception to batching). You open URLs only (rule 10); everything else in Chrome goes through form-reader or form-filler.
1. Run `python scripts/tracker.py`. Order open items: P0 first, then job deadline, then oldest. Skip `[PAUSED]` items. An `asked-drop` item from an earlier session with no answer: job `skipped` ("dropped: no answer to #<n>"), item to Answered, say so in one line.
2. For each item: rule-17 check; open its `url:` fresh in a new tab (`navigate`, no clicks); post one line: "#n Company: <do>. Say done / skip / drop."
3. **done:** carry that job on in the background from its next step (SKILL.md, Per job) and post the next item while it runs. A `review` item with edits → answer-optimiser revise, then form-filler `fill`; approved → ask the submit question alone (rule 1), then the next item. **skip:** leave it open. **drop:** job `skipped` with their reason, item to Answered.
4. Nothing new is drafted here. Stop when no item is left they can act on, or they say stop; then the Summary (SKILL.md).
