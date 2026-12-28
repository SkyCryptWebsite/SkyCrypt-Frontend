import { buttonVariants } from "$ui/button/button.svelte";
import { toggleVariants } from "$ui/toggle/toggle.svelte";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import "./layout.css";

const generated = import.meta.glob<string>("../lib/components/ui/*/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true
});
const surfaces = Object.values(generated)
  .filter((source) => /\bz-50\b/.test(source) && source.includes("bg-popover"))
  .map((source) => source.match(/data-slot="([\w-]+)"/)![1]);

function show(attributes: Record<string, string>, theme = "dark", performance = false) {
  document.documentElement.className = theme;
  document.documentElement.dataset.performance = String(performance);
  document.body.innerHTML = "";
  const element = document.createElement("button");
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.body.append(element);
  return element;
}

/** A drawer paints its background in `::before`. */
const surfaceStyle = (element: Element) =>
  getComputedStyle(element, element.getAttribute("data-slot") === "drawer-content" ? "::before" : null);

const opacity = (color: string) => Number(color.match(/\/ ([\d.]+)\)$/)?.[1] ?? 1);

describe("surfaces that open over the page", () => {
  it("finds them in the generated components", () => {
    expect(surfaces).toContain("dialog-content");
    expect(surfaces.length).toBeGreaterThan(7);
  });

  it.for(surfaces)("%s is glass without extra classes", (slot) => {
    const attributes = { "data-slot": slot, class: "bg-popover before:bg-popover before:absolute" };
    const glass = surfaceStyle(show(attributes));
    expect(glass.backdropFilter).toContain("blur");
    expect(opacity(glass.backgroundColor.replace("rgba(0, 0, 0, 0)", "oklch(0 0 0 / 0)"))).toBe(0);

    for (const [theme, performance] of [
      ["light", false],
      ["dark", true]
    ] as const) {
      const solid = surfaceStyle(show(attributes, theme, performance));
      expect(solid.backdropFilter).toBe("none");
      expect(opacity(solid.backgroundColor)).toBe(1);
    }
  });
});

describe("hover color", () => {
  const variants = {
    "ghost button": buttonVariants({ variant: "ghost" }),
    "outline button": buttonVariants({ variant: "outline" }),
    toggle: toggleVariants()
  };

  it.for(
    Object.entries(variants).flatMap(([name, classes]) => ["dark", "light"].map((theme) => [name, theme, classes]))
  )("a %s in %s mode gets the same see-through tint", async ([, theme, classes]) => {
    const element = show({ class: `${classes} transition-none!` }, theme);
    await userEvent.hover(element);
    expect(opacity(getComputedStyle(element).backgroundColor)).toBeCloseTo(0.1, 2);
  });
});
