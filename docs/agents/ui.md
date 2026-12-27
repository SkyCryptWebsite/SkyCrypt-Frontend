# UI conventions

- New pages and sections copy the stats page look: one glass surface holding `rounded-xl border` panels, `SectionSubtitle` headings, `AdditionStat` for "Label: value" facts, `rounded-xl border bg-background/50` cards that `interact:scale-95`, `rounded-full bg-foreground/10` filter pills, and `text-accent-2` for maxed or best values.
- Player data goes in a stats section before it gets its own page.
- The user dashboard (`/dashboard`) keeps separate glass cards over the site background (`glass-card.svelte`, `title-card.svelte`), a breadcrumb bar and the large profile card. The user rejected giving it the admin dashboard's single surface with panels.
- The admin dashboard follows the stats look: open with the work itself, facts as "Label: value" (`Fact.svelte`), and a `Panel.svelte` only around a group of facts. No stat tiles, tinted icon boxes, or subtitles that repeat the title. The box that compares the current and requested limit in the rate limit review is a wanted exception.
- Look for a shadcn-svelte component before writing markup (`ToggleGroup` for filters, `Alert` for notices, `Empty` for empty lists). After `shadcn-svelte add`, restore `package.json` and the lockfile if it changed versions of installed packages.
- Every button is a `Button` from `$ui/button`, also a small text one (`variant="link"`), never a bare `<button>`. Style it through `variant` and `size`. `class={buttonVariants(...)}` on a `Button` keeps the default variant's text color, which made the header search unreadable in light mode.
- Use Tailwind utilities, `cn()`, existing theme tokens and the primitives in `src/lib/components/ui/`.
- Charts use LayerChart through `$ui/chart`. Bars inside a tooltip use `BreakdownChart` (`src/lib/components/stats/`), which is plain HTML so that hovering doesn't download a chart library.
- Floating surfaces, chart tooltips included, use `rounded-xl border glass glass-bg-popover`, never an opaque `bg-background` box.
- Explanations behind an icon or value use `$ui/popover` with `openOnHover` on the trigger. Tooltips never open on touch screens.
- Encode static and animated images as AVIF, not WebP or GIF, except images in `og:image` and `twitter:image` tags: X doesn't support AVIF there, so those are PNG or JPG, and `static/img/bg.webp`, because the profile card's renderer can't read AVIF.

## Ads

Check every visual change with ads showing, whenever you check it in a browser.

1. Open the changed pages on the dev server with `?nitro_demo=1&nitroads_debug=1&nitro_demand=nitro`, at 1920, 1440 and 390 pixels wide. Set the width before loading: ads are picked at load. The right rail only shows from 1768px, and never on stats pages.
2. Use a normal browser, such as the browser preview. NitroPay skips Playwright and other automated browsers (`reason=bot`), so `check:pages`, e2e tests and headless screenshots show no ads. Never hide automation from NitroPay to get around that: it is their check for invalid traffic.
3. Run `localStorage.removeItem("skycryptNewsroomNotifications")` and reload, so the newsroom toast shows if there is a post.
4. Paste [`scripts/ad-overlap.js`](../../scripts/ad-overlap.js) into the browser's evaluate tool. `coveredAds` lists what sits on top of an ad and `hiddenControls` lists links and buttons stuck under one. An ad missing from `filledAds` was not checked. Open the menus, dialogs and toasts you changed and take a screenshot too: the script doesn't open them.
5. Compare with the unchanged code and fix overlaps your change adds. Overlays the visitor opens, such as dialogs, may cover ads, and so may the newsroom toast: visitors dismiss it.

The demo doesn't fill the floating video ad (bottom left, above the anchor), so keep that corner free: 300x169, or 178x100 on mobile. If you can't use a normal browser, report the ad check as not run.
