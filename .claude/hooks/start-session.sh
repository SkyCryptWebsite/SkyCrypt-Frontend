#!/usr/bin/env bash
# SessionStart: stops zsh from rejecting commands written for bash, and records which changes were there before the session.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# zsh aborts a command on an unmatched glob (--include=*.ts) and on a function named like an alias (g).
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "if [ -n \"\${ZSH_VERSION:-}\" ]; then setopt no_nomatch; unalias -m '?'; fi" >>"$CLAUDE_ENV_FILE"
fi

session=$(jq -r '.session_id // empty')
[ -z "$session" ] && exit 0
dir="$(git rev-parse --git-dir)/claude-sessions"
mkdir -p "$dir"
find "$dir" -type f -mtime +14 -delete
# A resumed or compacted session keeps its first record.
[ -e "$dir/$session" ] && exit 0
{ git diff HEAD --name-only --diff-filter=d -z; git ls-files -o --exclude-standard -z; } | xargs -0 shasum 2>/dev/null >"$dir/$session"
exit 0
