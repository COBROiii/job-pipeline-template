#!/usr/bin/env bash
# SessionEnd: commit what this machine left uncommitted, then push (CLAUDE.md rule 20), so the PC and laptop stay level.
# Lock (2026-12-03): while inbox/lock.md has any line (a /run ahead chat's scope or a flowcv/xlsx lock),
# another chat may be mid-edit, so nothing is staged; only commits already made are pushed.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

note=""
if grep -q '[^[:space:]]' inbox/lock.md 2>/dev/null; then
  [ -n "$(git status --porcelain 2>/dev/null)" ] && note="inbox/lock.md is held (another chat may be working), so uncommitted files were left. Delete stale lines in it if no other chat is running."
else
  git add -A 2>/dev/null
  # Never commit likely secrets: unstage them and say so.
  secrets=$(git diff --cached --name-only 2>/dev/null | grep -iE '(^|/)\.env|credential|secret|token|\.pem$|\.key$|\.p12$' || true)
  if [ -n "$secrets" ]; then
    echo "$secrets" | while IFS= read -r f; do git reset -q -- "$f" 2>/dev/null; done
    note="Not committed (looks like a secret): $(echo "$secrets" | tr '\n' ' ')"
  fi
  if ! git diff --cached --quiet 2>/dev/null; then
    git commit -q -m "session: auto-sync $(date '+%Y-%m-%d %H:%M') from $(hostname)" 2>/dev/null
  fi
fi

# Push only if there are local commits GitHub doesn't have yet.
if [ -n "$(git log --oneline @{u}..HEAD 2>/dev/null)" ]; then
  if ! git push -q 2>/dev/null; then
    # Remote moved on: rebase onto it and retry. On conflict, back out and leave the commits local
    # for the next session's pull to surface. With a dirty tree (lock held), leave them local too.
    if [ -z "$(git status --porcelain 2>/dev/null)" ] && git pull --rebase -q 2>/dev/null; then
      git push -q 2>/dev/null || note="$note Push failed after rebase; commits stay local."
    else
      git rebase --abort >/dev/null 2>&1
      note="$note Push failed (GitHub moved on or conflict); commits stay local for the next session start."
    fi
  fi
fi

[ -n "$note" ] && printf '{"systemMessage":"Sync: %s"}\n' "$(echo "$note" | tr -d '"\\' | sed 's/^ *//')"
exit 0
