#!/usr/bin/env bash
# SessionEnd: push commits this session made. It never stages or commits anything (CLAUDE.md rule 20):
# each command commits its own files by name, so a parallel chat's half-finished work is left alone.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Push only if there are local commits GitHub doesn't have yet.
if [ -n "$(git log --oneline @{u}..HEAD 2>/dev/null)" ]; then
  if ! git push -q 2>/dev/null; then
    # Remote moved on: rebase onto it and retry; on conflict, back out and leave
    # the commits local for the next session's pull to surface.
    # Never autostash another chat's uncommitted files: with a dirty tree, leave the commits local.
    if [ -z "$(git status --porcelain 2>/dev/null)" ] && git pull --rebase -q 2>/dev/null; then
      git push -q 2>/dev/null
    else
      git rebase --abort >/dev/null 2>&1
    fi
  fi
fi

# Uncommitted files are reported, not committed; the next session start repeats this.
left=$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')
[ "${left:-0}" -gt 0 ] && printf '{"systemMessage":"Sync: %s uncommitted file(s) left as they are (not pushed)."}\n' "$left"
exit 0
