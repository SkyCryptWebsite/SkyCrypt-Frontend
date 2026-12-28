# Agent failures

Agent mistakes that cost real time, kept as regression prompts. After a model or tooling upgrade, re-run the prompts: a rule whose failure no longer happens without it can be deleted.

Add an entry when you fix an instruction because of a failure. Newest first.

<!--
## YYYY-MM-DD: short title

Prompt: the request that triggered it
Expected: what should have happened
Failure: what the agent did instead
Fix: the rule, lint rule, hook or test that now prevents it (link it)
-->

## 2026-12-27: patterns in the user's corrections

Prompt: "clean up this page", "fix the delete dialog", "commit this", any long session that ends with the Stop hook
Expected: removals with a known reason, new UI that looks like the rest of the site, commits on `dev`, reviews that arrive
Failure: cleanups removed settings the user needed; ten prompts in a month corrected dialogs, menus and hovers that kept shadcn's own look; agents asked "`dev` or a new branch?" 48 times; the Stop hook timed out on long sessions, and Claude Code dropped its message whenever a listed comment contained "can't open"
Fix: the removal and branch rules in [`AGENTS.md`](../../AGENTS.md), shared surface and hover styles in `src/routes/layout.css`, `.claude/hooks/mentioned-files.mjs`, and a Stop hook that answers with JSON and names UI skills that weren't loaded

## 2026-12-25: habits found across a month of sessions

Prompt: a code search, a read-only question in a checkout with other uncommitted edits, "Open a PR against main for this", "make that an env variable so switching is easier"
Expected: searches that run, a last message that holds the report, PRs to the branch the user meant, env variables without fallbacks
Failure: zsh rejected unquoted globs in 119 sessions, so searches came back empty and were believed; the Stop hook blamed sessions for other agents' edits, and the replies to it replaced the report; a PR "against main" went to `dev` unasked; URLs moved to env stayed in the code as defaults
Fix: `.claude/hooks/start-session.sh`, `.claude/hooks/guard-bash.mjs`, a Stop hook that only looks at the session's own changes, no body line limit in commitlint, and the matching rules in [`AGENTS.md`](../../AGENTS.md)

## 2026-12-25: checks slowed down by waiting and by each other

Prompt: any change verified with builds, e2e tests or a dev server
Expected: one heavy run at a time, and waits that end when the server or job is ready
Failure: agents ran builds and e2e tests at the same time, so `pnpm lint` took 11 to 55 seconds, and spent about 37 minutes in a month in fixed sleeps
Fix: the build and polling rules under "Protect the user's machine" in [`AGENTS.md`](../../AGENTS.md)

## 2026-12-24: UI changes never checked against ads

Prompt: any UI change
Expected: the changed page is checked with ads showing, so nothing covers an ad or hides under one
Failure: agents only looked at pages without ads; headless browsers never get any, because NitroPay skips bots. The newsroom toast covered the stats page ad and the rail covered the footer's consent button
Fix: the Ads steps in [`ui.md`](ui.md#ads), `scripts/ad-overlap.js`, and a reminder in `.claude/hooks/verify-before-stop.sh` when `.svelte` or `.css` files change

## 2026-12-23: test and comment rules ignored

Prompt: any feature or fix
Expected: comments only for what the code can't say; tests only for changed behavior
Failure: agents wrote comments about the old code, and `shortcut:` comments because the ponytail plugin asks for them. Only lint was enforced, so nothing caught it
Fix: `.claude/hooks/verify-before-stop.sh` runs related tests and lists added comments and missing specs; `AGENTS.md` now says it overrides plugins
