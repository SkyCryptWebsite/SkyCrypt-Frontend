# UI conventions

- New pages and sections copy the stats page look: one glass surface holding `rounded-xl border` panels, `SectionSubtitle` headings, `AdditionStat` for "Label: value" facts, `rounded-xl border bg-background/50` cards that `interact:scale-95`, `rounded-full bg-foreground/10` filter pills, and `text-accent-2` for maxed or best values.
- Player data goes in a stats section before it gets its own page.
- The admin dashboard follows the same look: open with the work itself (the waiting requests), facts as "Label: value" (`fact.svelte`), and a panel only around a group of facts. No stat tiles, tinted icon boxes, or subtitles that repeat the title.
- Look for a shadcn-svelte component before writing markup (`ToggleGroup` for filters, `Alert` for notices, `Empty` for empty lists). After `shadcn-svelte add`, restore `package.json` and the lockfile if it changed versions of installed packages.
- Style a `Button` through `variant` and `size`. `class={buttonVariants(...)}` on a `Button` keeps the default variant's text color, which made the header search unreadable in light mode.
- Use Tailwind utilities, `cn()`, existing theme tokens and the primitives in `src/lib/components/ui/`. Every change must work with a keyboard, show focus, fit small screens and support all themes.
- Charts use LayerChart through `$ui/chart`. Bar charts inside a tooltip use `BreakdownChart` (`src/lib/components/stats/`).
- Floating surfaces, chart tooltips included, use `rounded-xl border glass bg-transparent glass-bg-popover performance:bg-popover`, never an opaque `bg-background` box.
- Explanations behind an icon or value use `$ui/popover` with `openOnHover` on the trigger. Tooltips never open on touch screens.
- Encode static and animated images as AVIF, not WebP or GIF.
