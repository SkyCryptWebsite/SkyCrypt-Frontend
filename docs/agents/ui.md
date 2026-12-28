# UI conventions

- New pages and sections copy the stats page look: one glass surface holding `rounded-xl border` panels, `SectionSubtitle` headings, `AdditionStat` for "Label: value" facts, `rounded-xl border bg-background/50` cards that `interact:scale-95`, `rounded-full bg-foreground/10` filter pills, and `text-accent-2` for maxed or best values.
- Player data goes in a stats section before it gets its own page.
- The user dashboard (`/dashboard`) keeps separate glass cards over the site background (`glass-card.svelte`, `title-card.svelte`), a breadcrumb bar and the large profile card. The user rejected giving it the admin dashboard's single surface with panels.
- The admin dashboard follows the stats look: open with the work itself, facts as "Label: value" (`Fact.svelte`), and a `Panel.svelte` only around a group of facts. No stat tiles, tinted icon boxes, or subtitles that repeat the title. The box that compares the current and requested limit in the rate limit review is a wanted exception.
- Look for a shadcn-svelte component before writing markup (`ToggleGroup` for filters, `Alert` for notices, `Empty` for empty lists). After `shadcn-svelte add`, restore `package.json` and the lockfile if it changed versions of installed packages.
- Every button is a `Button` from `$ui/button`, also a small text one (`variant="link"`), never a bare `<button>`. Style it through `variant` and `size`. `class={buttonVariants(...)}` on a `Button` keeps the default variant's text color, which made the header search unreadable in light mode.
- Use Tailwind utilities, `cn()`, existing theme tokens and the primitives in `src/lib/components/ui/`.
- Charts use LayerChart through `$ui/chart`. Bars inside a tooltip use `BreakdownChart` (`src/lib/components/stats/`), which is plain HTML so that hovering doesn't download a chart library.
- Dialogs, sheets, drawers, popovers and menus from `$ui` get their glass from the `[data-slot]` rules in `src/routes/layout.css`, and ghost and outline buttons and toggles get their hover there. Don't add classes for either. Change a look for the whole site in that file, not in one component. Its spec fails when `pnpm update:shadcn` brings a surface or hover that the rules miss.
- Floating surfaces you build yourself, chart tooltips included, use `rounded-xl border glass glass-bg-popover`, never an opaque `bg-background` box. Rows and buttons you build yourself use `hover:bg-foreground/10`, never `bg-muted` or `bg-accent`.
- Explanations behind an icon or value use `$ui/popover` with `openOnHover` on the trigger. Tooltips never open on touch screens.
- Encode static and animated images as AVIF, not WebP or GIF, except images in `og:image` and `twitter:image` tags: X doesn't support AVIF there, so those are PNG or JPG, and `static/img/bg.webp`, because the profile card's renderer can't read AVIF.

## Before and after screenshots

`pnpm before-after /leaderboards /stats/tiltedhoney` takes them at 1440 and 390 pixels wide, of `HEAD` in a temporary copy and of your changes on `localhost:5173`. It needs the backend and your own `pnpm dev`. Views without a difference are reported as `same`. Show the others to the user next to each other.

- `--light` adds light mode.
- `--ref origin/prod` compares with another commit, `--after <url>` with another server.
- `--as admin` or `--as user` signs in as a temporary user.
- `--steps <file>` runs `export default async (page, { path, width, theme }) => {}` before each screenshot, to open a dialog or hover something. Keep that file outside the repo.

Launch your own Playwright scripts on a Mac with `args: ["--use-angle=metal"]`, as this one does. Headless Chromium draws in software otherwise, so blur looks different from what visitors see.

Never undo changes in the checkout to get the old look: other agents and the user's server run on the same files.

## Ads

Check every visual change with ads showing, whenever you check it in a browser.

1. Open the changed pages on the dev server with `?nitro_demo=1&nitroads_debug=1&nitro_demand=nitro&nitro_outstream=nitro`, at 1920, 1440 and 390 pixels wide. Set the width before loading: ads are picked at load. The right rail only shows from 1768px, and never on stats pages.
2. Use a normal browser, such as the browser preview. NitroPay skips Playwright and other automated browsers (`reason=bot`), so `check:pages`, e2e tests and headless screenshots show no ads. Never hide automation from NitroPay to get around that: it is their check for invalid traffic.
3. Run `localStorage.removeItem("skycryptNewsroomNotifications")` and reload, so the newsroom toast shows if there is a post.
4. Paste [`scripts/ad-overlap.js`](../../scripts/ad-overlap.js) into the browser's evaluate tool. `coveredAds` lists what sits on top of an ad and `hiddenControls` lists links and buttons stuck under one. An ad missing from `filledAds` was not checked. Open the menus, dialogs and toasts you changed and take a screenshot too: the script doesn't open them.
5. Compare with the unchanged code and fix overlaps your change adds. Nothing that opens by itself may cover an ad, toasts included, also while scrolling: the stats page ad scrolls through where toasts sit. Only overlays the visitor opens, such as dialogs, may cover ads.

The floating video ad sits bottom left, above the anchor: 300x169, or 178x100 on mobile. It can arrive before the anchor, so check both moments. If you can't use a normal browser, report the ad check as not run.

### NitroPay parameters

NitroPay's ads script reads these from the page address. They come from reading `ads-2761.js` in December 2026, so they can change. The first four were tried; the others were not. Names and values are case-sensitive and go before any `#`.

| Parameter         | Values              | Effect                                                                        |
| ----------------- | ------------------- | ----------------------------------------------------------------------------- |
| `nitro_demo`      | `0`, `1`            | Sample ads off or on                                                          |
| `nitro_demand`    | `nitro`, `scalibur` | Who fills the ads                                                             |
| `nitro_outstream` | `nitro`, `scalibur` | Who fills the floating video ad. The sample video only shows with `nitro`     |
| `nitroads_debug`  | `0`, `1`, `2`       | Console logging: info, debug, trace                                           |
| `nitro_exp`       | `name:on,name:off`  | Force experiments: `usfloor`, `railsizes`, `pbfloors`, `vrefresh`, `sclheavy` |
| `nitro_skin`      | `demo` or a skin ID | Preview a page skin. An ID is remembered for an hour                          |
| `nitro_test`      | none                | Mark requests to Google Ad Manager as a test                                  |
| `safeframe`       | `0`, `1`            | SafeFrame rendering off or on                                                 |
| `confiant`        | `0`, `1`            | Confiant's ad security off or on                                              |
| `gdpr_debug`      | `1`                 | Act as if GDPR applies, for the consent popup                                 |
| `usp_debug`       | `1`                 | Load the US privacy flow                                                      |
| `pbjs_debug`      | `true`              | Prebid logging                                                                |

In-app navigation drops the parameters. To keep a setting across pages, use localStorage: `nitro.override.demand` and `nitro.override.outstream` take the same values. Remove them afterwards. `nitroAds.getDebugInfo().overrides` shows what is active.
