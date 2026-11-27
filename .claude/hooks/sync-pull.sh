#!/usr/bin/env bash
# SessionStart: bring this machine up to date with GitHub before any work starts.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
# Silence the "LF will be replaced by CRLF" warning on every commit (it only fills Claude's context).
git config core.safecrlf false

dirty=$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')
if [ "${dirty:-0}" -gt 0 ]; then
  # Another chat may be mid-edit in this checkout: never autostash its files. Fetch only and report.
  git fetch -q 2>/dev/null
  behind=$(git rev-list --count HEAD..@{u} 2>/dev/null || echo "?")
  out="pull skipped, $dirty uncommitted file(s), $behind commit(s) behind GitHub"
  pulled=1
elif out=$(git pull --rebase --autostash 2>&1); then
  out=$(echo "$out" | tail -1 | tr -cd '[:alnum:] .,-')
  pulled=1
else
  pulled=0
fi
if [ "$pulled" = 1 ]; then
  msg="Sync: $out."
  case "$out" in "pull skipped"*) msg="$msg Commit your own files by path, then git pull --rebase when the tree is clean (rule 20).";; *) msg="Sync: pulled latest from GitHub ($out).";; esac
  # Pick up where we left off: open inbox items and provisional decisions (CLAUDE.md rule 14).
  n=$(awk '/^## Open/{o=1} /^## Answered/{o=0} o && /^- #/{c++} END{print c+0}' inbox/waiting-on-user.md 2>/dev/null)
  d=$(awk '/^## Decided/{o=1} /^## Open/{o=0} o && /^- #/{c++} END{print c+0}' inbox/waiting-on-user.md 2>/dev/null)
  left=$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  [ "${left:-0}" -gt 0 ] && [ "${dirty:-0}" -eq 0 ] && msg="$msg $left uncommitted file(s) from an earlier or parallel session: leave them unless they are yours (rule 20)."
  if [ "${n:-0}" -gt 0 ] || [ "${d:-0}" -gt 0 ]; then
    msg="$msg Inbox: $n items waiting on you, $d decided for review (inbox/waiting-on-user.md). Run python scripts/tracker.py and show its Waiting on you groups (sign-ins together, reviews together) and any Decided items as one batch first, then start whatever does not need them (CLAUDE.md rule 14)."
    printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$msg" "$msg"
  else
    printf '{"systemMessage":"%s"}\n' "$msg"
  fi
else
  git rebase --abort >/dev/null 2>&1
  msg="Sync: git pull --rebase FAILED (conflict or network). Nothing was discarded; local files are as they were before the pull. Tell the user before doing any work (CLAUDE.md rule 20)."
  printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$msg" "$msg"
fi
exit 0
