#!/usr/bin/env bash
# SessionStart: bring this machine up to date with GitHub before any work starts.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
# Silence the "LF will be replaced by CRLF" warning on every commit (it only fills Claude's context).
git config core.safecrlf false

if out=$(git pull --rebase --autostash 2>&1); then
  msg="Sync: pulled latest from GitHub ($(echo "$out" | tail -1 | tr -cd '[:alnum:] .,-'))."
  # Pick up where we left off: open inbox items, provisional decisions, tonight's list, night flag, last digest (CLAUDE.md rule 14).
  n=$(awk '/^## Open/{o=1} /^## Answered/{o=0} o && /^- #/{c++} END{print c+0}' inbox/waiting-on-user.md 2>/dev/null)
  d=$(awk '/^## Decided/{o=1} /^## Open/{o=0} o && /^- #/{c++} END{print c+0}' inbox/waiting-on-user.md 2>/dev/null)
  t=$(awk '/^## List/{o=1;next} o && /^[a-z]/{c++} END{print c+0}' NIGHT.md 2>/dev/null)
  extra=""
  grep -qs "mode: night" inbox/lock.md && extra="$extra Night flag set (inbox/lock.md): a night run is going or crashed; delete the file if none is running."
  last=$(ls inbox/digest-*.md 2>/dev/null | tail -n 1)
  [ -n "$last" ] && extra="$extra Latest digest: $last."
  [ "${t:-0}" -gt 0 ] && extra="$extra NIGHT.md has $t jobs queued."
  if [ "${n:-0}" -gt 0 ] || [ "${d:-0}" -gt 0 ]; then
    msg="$msg Inbox: $n items waiting on the user, $d decided for review (inbox/waiting-on-user.md).$extra Show them as one numbered batch first, then start whatever doesn't need him (CLAUDE.md rule 14)."
    printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}
' "$msg" "$msg"
  else
    msg="$msg$extra"
    printf '{"systemMessage":"%s"}
' "$msg"
  fi
else
  git rebase --abort >/dev/null 2>&1
  msg="Sync: git pull --rebase FAILED (conflict or network). Nothing was discarded; local files are as they were before the pull. Tell the user before doing any work, per Syncing in CLAUDE.md."
  printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$msg" "$msg"
fi
exit 0
