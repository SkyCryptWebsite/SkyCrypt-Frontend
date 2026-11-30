# UI conventions

- New pages and sections copy the stats page look: one glass surface holding `rounded-xl border` panels, `SectionSubtitle` headings, `AdditionStat` for "Label: value" facts, `rounded-xl border bg-background/50` cards that `interact:scale-95`, `rounded-full bg-foreground/10` filter pills, and `text-accent-2` for maxed or best values.
- Player data goes in a stats section before it gets its own page.
- Use Tailwind utilities, `cn()`, existing theme tokens and the primitives in `src/lib/components/ui/`. Every change must work with a keyboard, show focus, fit small screens and support all themes.
- Charts use LayerChart through `$ui/chart`. Bar charts inside a tooltip use `BreakdownChart` (`src/lib/components/stats/`).
- Floating surfaces, chart tooltips included, use `rounded-xl border glass bg-transparent glass-bg-popover performance:bg-popover`, never an opaque `bg-background` box.
- Explanations behind an icon or value use `$ui/popover` with `openOnHover` on the trigger. Tooltips never open on touch screens.
- Encode static and animated images as AVIF, not WebP or GIF.
