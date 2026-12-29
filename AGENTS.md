# AGENTS.md

SkyCrypt is a Hypixel SkyBlock profile viewer: SvelteKit 3 with async Svelte 5, remote functions, Tailwind CSS 4 and the Node adapter. Profile data comes from the Go backend in the separate SkyCrypt-Backend repository. Setup and release policy are in `CONTRIBUTING.md`.

## Read first when the task touches

| Topic                                                 | Read                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| Any feature or fix visitors can see                   | [`docs/agents/surfaces.md`](docs/agents/surfaces.md)               |
| UI, pages, charts, popovers, images, ads              | [`docs/agents/ui.md`](docs/agents/ui.md)                           |
| Newsroom posts, comments, banners, Edra editor        | [`docs/agents/newsroom.md`](docs/agents/newsroom.md)               |
| AI checks of user content                             | [`docs/agents/moderation.md`](docs/agents/moderation.md)           |
| Cloudflare, nginx, bots, caching, rate limits         | [`docs/agents/cloudflare.md`](docs/agents/cloudflare.md)           |
| Production logs, traces, HyperDX                      | [`docs/agents/production-logs.md`](docs/agents/production-logs.md) |
| Generated API clients (`src/lib/shared/api/`)         | `src/lib/shared/api/AGENTS.md`                                     |
| Database schema and migrations (`src/lib/server/db/`) | `src/lib/server/db/AGENTS.md`                                      |

## Priorities

1. **Fast profiles.** The profile page is the product. Show what is ready and let slow or optional data (embeds, co-op names, leaderboards, news) load on its own, without holding up the page or failing it. Avoid request waterfalls, large client payloads and animations that keep repainting.
2. **Every visitor.** Phones, touch, keyboards, screen readers, light mode and weak GPUs are normal use, not follow-ups.
3. **Simple systems.** Find the real constraint, then build the smallest thing that makes the correct behavior unsurprising. Don't keep complexity because it exists, or add machinery for needs nobody has. Leave unrelated cleanup out of the change and mention it instead.

## Working with the user

- Ask before starting non-trivial work when the request leaves a real choice open: who can use it, limits, what happens to existing data. Don't settle those alone, and don't add visitor-facing text or features nobody asked for.
- "Everything" and "all" mean every one. List the items first (`git ls-files`), go through the whole list, and name anything you left out.
- If a rule here gets in the way of the task, say so and get the user's approval before breaking it.
- Never stage (`git add`, `git mv`, `git rm`) unless asked; the user stages after reviewing. Use plain `mv`/`rm`.
- Before you remove something (a setting, an option, a feature, a text), find out why it was added (`git log -S '<text>' -- <file>`, then the commit or PR). Give that reason in your report. If it still applies or you can't find one, ask before removing it.
- Commit or push only when asked. Work and commit on `dev`, unless the request names another branch. Only create a branch when the user asks for one or for a PR into `dev`. Don't ask which branch to use. When nobody asked for a commit, leave the subject out of your report.
- Commit only the paths your task changed (`git commit <paths>`), never `git add -A`, `-u` or `.`: other uncommitted work is the user's. If a hook rejects a commit, fix that commit before making the next one, or its files end up in the wrong one.
- The branches are `dev` (beta) and `prod` (stable). There is no `main`: when the user says `main`, ask which one they mean before you open a PR.
- Never add `Co-Authored-By` or other AI attribution to commits. A PR description gets it only when the user asks for it.
- Gather evidence yourself instead of asking the user to paste it: `gh run view <id> --log-failed`, the Dokploy MCP for containers and logs, the HyperDX (clickstack) MCP for errors and traces, the preview tools for browser console. Use `gh`, not the GitHub MCP, which may be signed in to another account.

## Protect the user's machine

Other agents, dev servers and checkouts of this repo often run at the same time.

- Stop only processes you started, by the PID or task you recorded. A hook blocks `pkill`, `killall`, killing whatever holds a port, `git stash` and `git reset --hard`: they have hit the user's server and other agents' work.
- Before using a server that is already on port 5173, check that it runs from your checkout (`lsof -a -p <pid> -d cwd`). Playwright reuses any server there and `check:pages` defaults to it, so both can pass against another checkout's code. If it isn't yours, start `pnpm dev --port <free port> --strictPort` and pass that URL to `check:pages`. For e2e, stop your own dev server first (Vite allows one per checkout) and run `E2E_PORT=<free port> pnpm test:e2e`, which starts its own server and fails if the port is taken.
- The local database is shared between checkouts and holds the user's data. Running migrations and adding test rows is fine. Don't reset it, delete its volume or run `pnpm db:push` without asking.
- Put a limit on scripts that loop over builds, pages or players: a fixed item count and a timeout. Player lookups also spend Hypixel and Mojang rate limits.
- Before `pnpm build` or the e2e tests, look for another run with `pgrep -fl 'playwright.*test|vite.* build'`. If there is one, do other work or wait for it, with a timeout; if it is still running then, say so in your report instead of starting a second. Parallel runs slow each other several times over and cause false test timeouts.
- Wait for a server or job by polling for it with a limit (`timeout 60 sh -c 'until curl -sf -o /dev/null <url>; do sleep 0.5; done'`), never with a fixed `sleep`. A hook blocks those too.

## Toolchain

- Node 26 and pnpm 12 only. Keep `pnpm-lock.yaml` in sync.
- Check official docs before implementing: the Svelte MCP for Svelte/SvelteKit (pass `--async`; this project compiles async Svelte), the library's own docs, the Node 26 docs. Prefer SvelteKit features, then Node built-ins, then installed libraries, then hand-written code.
- For every `.svelte` change, however small: read the matching Svelte docs page before the first edit, run `svelte-autofixer` on each changed file after the last edit, and name the docs you read in your report.

## Code conventions

- Load and mutate data with remote functions in `*.remote.ts`, not new `+page.server.ts` files. Validate inputs and check authentication and authorization inside every protected function, even when the route or UI already hides it.
- Components build the sections in `src/lib/sections/`, and `src/lib/layouts/stats/Main.svelte` renders those sections.
- Imports use the aliases in `vite.config.ts` (`#lib`, `$ctx`, `$types`, `$ui`, `$utils`). Leave shadcn files in `src/lib/components/ui/` in their generated style.
- Minimum browsers: Chrome 111, Safari 16.4 (macOS and iOS) and Firefox 128. The build lowers syntax only, so check newer CSS features and web APIs against these versions on MDN. Use a newer one only with feature detection or as an enhancement whose absence breaks nothing.
- A value that moves to an env variable leaves the code completely: no default or fallback, also not in `src/env.ts`, and no copy in tests. Declare it in `src/env.ts` as required, put the value in `.env.example`, and tell the user to set it before deploying.
- Never print secret values. To see which settings exist, print names only: `sed 's/=.*//' .env`.
- Credentials and database access stay in server-only code. Every `PUBLIC_*` env var reaches the browser. Keep request-specific user state out of module-level server globals.
- Server code logs with evlog (ESLint blocks `console.*`). Inside a request, add fields to the wide event with `locals.log.set({ ... })` instead of new log lines. Outside one, `log.error({ action: "domain.event", error })` so HyperDX can filter on `action`. Browser code uses `log` from `evlog/client`; its payload hits the unauthenticated `/api/client-logs`, so change `src/lib/server/client-logs.ts` before extending it.
- `src/routes/api/internal/` is called only by the Go backend and guarded by `requireBackendToken`. The backend rate limits API keys, so Better Auth's API key rate limiter stays off.
- Default to no comment. Add one only for a non-obvious reason, a gotcha or a security constraint, in one line where possible. Never describe the change, the old code or what the next line does; that belongs in the commit message.
- These rules override plugins and skills. In particular, don't write ponytail's `shortcut:` comments or add a test only because a plugin asks for one.

## Tests

- When behavior changes, add a regression test beside the code, or extend the existing spec. Write it first and watch it fail, then make the change. No behavior change, no new test. `*.spec.ts` runs in Node, `*.svelte.spec.ts` in Chromium. Reuse `src/test-utils/`. Tag e2e tests that need live player data `@live`: CI has no Hypixel key and skips them, so run them locally.
- Test logic, parsing, edge cases, security checks, persistence and flows that broke before. Don't test that markup renders, a class is applied or a constant has its current value; delete such tests when you find them.

## Commands and verification

| Command                                                | Use                                                |
| ------------------------------------------------------ | -------------------------------------------------- |
| `pnpm lint`                                            | oxfmt check, ESLint, `svelte-check`                |
| `pnpm exec oxfmt --write <files>`                      | Format only the files you changed                  |
| `pnpm exec vitest run --project server\|client <file>` | Focused test (client needs Playwright Chromium)    |
| `pnpm test:e2e [file]`                                 | Playwright tests in `e2e/` (needs the backend)     |
| `pnpm check:pages [baseUrl] [paths...]`                | Fail on console/CSP/HTTP errors and phone overflow |
| `pnpm before-after [paths...]`                         | Screenshots of `HEAD` and of your changes          |
| `pnpm build`                                           | Production build                                   |

- Before calling a visitor-facing change done, go through [`docs/agents/surfaces.md`](docs/agents/surfaces.md) and report any line you left out.
- Before reporting code changes done, run `pnpm lint`, the relevant tests and `pnpm build`. After changing UI, routes, CSP, headers or third-party scripts, also run `pnpm check:pages` against the dev server with the touched paths.
- Whenever you check a UI change in a browser, check it with sample ads too, following [Ads](docs/agents/ui.md#ads). `check:pages` and e2e tests never show ads.
- If a check needs the backend or dev server, start it yourself (`go run main.go` in SkyCrypt-Backend, `pnpm dev` here) and stop it afterwards. Check profile pages with `tiltedhoney` or `Refraction`.
- Cloudflare blocks headless browsers on the public sites; check those in the browser preview.
- Report what you ran, the results, and what you couldn't run. A skipped check is never a pass.
- A Claude Code Stop hook (`.claude/settings.json`) runs `pnpm lint` and the related tests on the uncommitted changes your session made, and lists added comments and missing specs to review. When it stops you, don't repeat your report, because the user sees both messages: add one or two sentences on what changed since, and correct anything in it that is no longer true.

## Commits and releases

Conventional Commits (commitlint enforces them). Open a PR only when asked. Write titles in plain language about the effect (`fix(leaderboards): keep player names readable on phones`), and start the description with the problem, then the fix, then how you proved it. UI changes need [before and after screenshots](docs/agents/ui.md#before-and-after-screenshots), attached to the PR and never committed. When handling review comments, check each finding against the code, fix the real ones and give a reason for dismissing the rest. Add a changeset with `pnpm changeset` for user-facing changes, not for agent docs. Run release scripts only for an explicit release task. License rules: `NOTICE` is authoritative; mirror changes in `static/BRAND_ASSETS_LICENSE` and `REUSE.toml`.

## Maintaining these files

Agent instructions live here and in the files linked above, not in an agent's private memory. When the user corrects you in a way that should apply to future work, add or update the rule and mention it in your report. Log agent failures that cost real time in [`docs/agents/failures.md`](docs/agents/failures.md). Every rule must name a failure it prevents: prefer a lint rule, hook or test over prose, put local rules in the nearest nested `AGENTS.md` or topic doc, and delete rules that are no longer true. No machine-specific paths. Document decisions, constraints and traps that the code can't show, not features, file lists or control flow. When something changes, rewrite the old text instead of adding a second account.
