#!/usr/bin/env bash
# Stop: checks uncommitted changes against AGENTS.md. Runs pnpm lint and the tests related to changed source files,
# then asks the agent to review missing specs, added comments and pages. Each set of changes is checked once.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# A second stop after this hook blocked lets the turn end, so a check that can't pass never loops.
if [ "$(jq -r '.stop_hook_active // false')" = "true" ]; then exit 0; fi

changed=$(git status --porcelain --untracked-files=all | cut -c4-)
[ -z "$changed" ] && exit 0

gitdir=$(git rev-parse --git-dir)
state="$gitdir/claude-verified"
hash=$({ git diff HEAD; git ls-files -o --exclude-standard -z | xargs -0 shasum 2>/dev/null; } | shasum | cut -d' ' -f1)
[ "$(cat "$state" 2>/dev/null)" = "$hash" ] && exit 0

if ! output=$(pnpm lint 2>&1); then
  echo "pnpm lint failed on the uncommitted changes. Fix it, or tell the user why it can't pass:" >&2
  echo "$output" | tail -40 >&2
  exit 2
fi

specs=0
sources=()
while IFS= read -r -d '' file; do
  case "$file" in
    *.spec.ts) specs=1 ;;
    src/lib/components/ui/* | src/lib/shared/api/*-generated*) ;;
    src/*.ts | src/*.svelte) sources+=("$file") ;;
  esac
done < <(git diff HEAD --name-only --diff-filter=d -z; git ls-files -o --exclude-standard -z)

if [ ${#sources[@]} -gt 0 ] && ! output=$(pnpm exec vitest related --run --passWithNoTests "${sources[@]}" 2>&1); then
  echo "Tests related to the uncommitted changes failed. Fix the cause, or tell the user why they can't pass:" >&2
  echo "$output" | tail -60 >&2
  exit 2
fi
echo "$hash" >"$state"

notes=""
if [ ${#sources[@]} -gt 0 ] && [ $specs = 0 ]; then
  notes+="- Source changed but no spec did. If behavior changed, add a regression test per AGENTS.md; if not, say so in your report. Don't add a test just to satisfy this check."$'\n'
fi

comments=$({
  git diff HEAD -U0 --no-color --no-ext-diff -- src scripts
  git ls-files -o --exclude-standard -z -- src scripts | while IFS= read -r -d '' file; do
    git diff --no-index -U0 --no-color --no-ext-diff -- /dev/null "$file"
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

if echo "$changed" | grep -qE '^(vite\.config\.ts|src/routes/|src/hooks\.|src/app\.html|static/)'; then
  notes+="- These changes touch UI, routes, CSP or headers: run 'pnpm check:pages <paths>' against the dev server, or tell the user it couldn't run and why."$'\n'
fi

if echo "$changed" | grep -qE '^src/.*\.(svelte|css)$'; then
  notes+="- These changes touch UI: check the affected pages with sample ads, following 'Ads' in docs/agents/ui.md, or tell the user it wasn't done and why."$'\n'
fi

[ -z "$notes" ] && exit 0
printf 'pnpm lint and related tests passed. Before you finish:\n%s' "$notes" >&2
exit 2
