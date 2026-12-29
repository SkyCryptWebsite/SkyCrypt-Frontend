#!/usr/bin/env bash
# Stop: checks the uncommitted changes this session made against AGENTS.md. Runs pnpm lint and the tests related to changed
# source files, then asks the agent to review missing specs, added comments and pages. Each set of changes is checked once.
set -uo pipefail
hooks=$(cd "$(dirname "$0")" && pwd)
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

input=$(cat)
# A second stop after this hook blocked lets the turn end, so a check that can't pass never loops.
if [ "$(jq -r '.stop_hook_active // false' <<<"$input")" = "true" ]; then exit 0; fi

gitdir=$(git rev-parse --git-dir)
session=$(jq -r '.session_id // empty' <<<"$input")
transcript=$(jq -r '.transcript_path // empty' <<<"$input")
[ -r "$transcript" ] || transcript=""
before="$gitdir/claude-sessions/$session"
[ -n "$session" ] && [ -r "$before" ] || before=/dev/null

# Exit code 2 would lose any message that contains "can't open": Claude Code then takes the hook for missing.
block() { jq -Rs '{decision: "block", reason: .}'; }
mentioned() { if [ -n "$transcript" ]; then "$hooks/mentioned-files.mjs" "$transcript"; else cat; fi; }
ran() { [ -n "$transcript" ] && grep -rqE "\"(command|url|code|expression)\":\"([^\"\\\\]|\\\\.)*($1)" "$transcript" "${transcript%.jsonl}" 2>/dev/null; }
loaded() { [ -n "$transcript" ] && grep -rqE "Base directory for this skill: [^\"]*/$1(\\\\n|\")|/skills/$1/SKILL\.md" "$transcript" "${transcript%.jsonl}" 2>/dev/null; }

# The user and other agents edit this checkout too. Skip files that haven't changed since the session started, and files
# it never mentioned.
own=()
while IFS= read -r file; do own+=("$file"); done < <(
  { git diff HEAD --name-only --diff-filter=d -z; git ls-files -o --exclude-standard -z; } |
    xargs -0 shasum 2>/dev/null | grep -vxFf "$before" | cut -c43- | mentioned
)
[ ${#own[@]} -eq 0 ] && exit 0
changed=$(printf '%s\n' "${own[@]}")

state="$gitdir/claude-verified"
hash=$(shasum "${own[@]}" | shasum | cut -d' ' -f1)
[ "$(cat "$state" 2>/dev/null)" = "$hash" ] && exit 0

report="The user still sees your last message, so don't repeat it. End with one or two sentences: what you changed since then, and a correction of anything in it that is no longer true."

if ! output=$(pnpm lint 2>&1); then
  if grep -qF -f <(printf '%s\n' "${own[@]}") <<<"$output"; then
    message="pnpm lint failed on your changes. Fix it, or tell the user why it can't pass."
  else
    message="pnpm lint failed in files you didn't change. Fix it if your changes caused it. If it's someone else's unfinished work, leave it and tell the user."
  fi
  { echo "$message $report"; echo "$output" | tail -40; } | block
  exit 0
fi

specs=0
sources=()
while IFS= read -r -d '' file; do
  case "$file" in
    *.spec.ts) specs=1 ;;
    src/lib/components/ui/* | src/lib/shared/api/*-generated*) ;;
    src/*.ts | src/*.svelte) sources+=("$file") ;;
  esac
done < <(printf '%s\0' "${own[@]}")

if [ ${#sources[@]} -gt 0 ] && ! output=$(pnpm exec vitest related --run --passWithNoTests "${sources[@]}" 2>&1); then
  { echo "Tests related to your changes failed. Fix the cause, or tell the user why they can't pass. $report"; echo "$output" | tail -60; } | block
  exit 0
fi
echo "$hash" >"$state"

notes=""
if [ ${#sources[@]} -gt 0 ] && [ $specs = 0 ]; then
  notes+="- Source changed but no spec did. If behavior changed, add a regression test per AGENTS.md; if not, say so in your report. Don't add a test just to satisfy this check."$'\n'
fi

comments=$({
  for file in "${own[@]}"; do
    case "$file" in (src/* | scripts/*) ;; (*) continue ;; esac
    if git ls-files --error-unmatch -- "$file" >/dev/null 2>&1; then
      git diff HEAD -U0 --no-color --no-ext-diff -- "$file"
    else
      git diff --no-index -U0 --no-color --no-ext-diff -- /dev/null "$file"
    fi
  done
} | awk '
  /^\+\+\+ / { file = substr($0, 7); skip = file !~ /\.(ts|js|mjs|svelte|css)$/ || file ~ /components\/ui\/|-generated/; next }
  !skip && /^\+/ {
    line = substr($0, 2)
    if (line ~ /^[ \t]*(\/\/|\/\*|\*|<!--)/ || line ~ /[;,{})] +\/\/ /) {
      if (line ~ /eslint-disable|@ts-expect-error/ || line ~ /^[ \t]*\*+\/$/) next
      sub(/^[ \t]+/, "", line); print "  " file ": " line
    }
  }')
if [ -n "$comments" ] && [ "$(cat "$gitdir/claude-comments" 2>/dev/null)" != "$comments" ]; then
  echo "$comments" >"$gitdir/claude-comments"
  notes+="- Reread the comments these changes add. Delete each one that restates the code, describes the change or the old code, or uses a plugin's 'shortcut:' format. Shorten the rest:"$'\n'"$(echo "$comments" | head -60)"$'\n'
fi

if echo "$changed" | grep -qE '^(vite\.config\.ts|src/routes/|src/hooks\.|src/app\.html|static/)' && ! ran 'check:pages|check-pages'; then
  notes+="- These changes touch UI, routes, CSP or headers: run 'pnpm check:pages <paths>' against the dev server, or tell the user it couldn't run and why."$'\n'
fi

if echo "$changed" | grep -qE '^src/.*\.(svelte|css)$' && ! ran 'nitro_demo|coveredAds'; then
  notes+="- These changes touch UI: check the affected pages with sample ads, following 'Ads' in docs/agents/ui.md, or tell the user it wasn't done and why."$'\n'
fi

skills=""
if echo "$changed" | grep -qE '^src/.*\.svelte(\.ts)?$' && ! loaded svelte-core-bestpractices; then skills+=" svelte:svelte-core-bestpractices"; fi
if echo "$changed" | grep -qE '^src/.*\.(svelte|css)$' && ! loaded antislop; then skills+=" antislop:antislop"; fi
if [ -n "$skills" ]; then
  notes+="- You changed UI without these skills:$skills. Load the ones you have, check your changes against them and fix what doesn't follow them."$'\n'
fi

[ -z "$notes" ] && exit 0
printf 'pnpm lint and related tests passed. Before you finish:\n%s%s\n' "$notes" "$report" | block
