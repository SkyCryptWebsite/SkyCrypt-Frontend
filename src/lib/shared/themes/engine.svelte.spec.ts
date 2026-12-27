import { afterEach, beforeEach, describe, it } from "vitest";
import { DEFAULT_THEME } from "./defaults";
import { mergeThemeWithDefaults, RUNTIME_THEMES_STYLE_ID, ThemeEngine } from "./engine";
import type { PartialThemeV5, ThemeV5 } from "./schema";

function customTheme(id = "custom-theme"): ThemeV5 {
  return {
    ...DEFAULT_THEME,
    metadata: {
      ...DEFAULT_THEME.metadata,
      id,
      name: "Custom Theme",
      author: "Tester"
    },
    modes: {
      dark: {
        cssVars: {
          primary: "oklch(0.5 0.1 100)",
          accent3: "oklch(0.6 0.1 80)",
          radius: "1rem"
        },
        extras: {
          minecraft: {
            palette: "nice-dark",
            overrides: {
              a: "oklch(0.9 0.1 100)"
            }
          },
          pageBackground: {
            url: "https://example.com/bg.png"
          }
        }
      },
      light: {
        cssVars: {
          primary: "oklch(0.7 0.1 100)"
        }
      }
    }
  };
}

function withDarkExtras(theme: ThemeV5, extras: ThemeV5["modes"]["dark"]["extras"]): ThemeV5 {
  return {
    ...theme,
    modes: {
      ...theme.modes,
      dark: {
        ...theme.modes.dark,
        extras
      }
    }
  };
}

function runtimeStyle(): HTMLStyleElement | null {
  return document.getElementById(RUNTIME_THEMES_STYLE_ID) as HTMLStyleElement | null;
}

describe("Theme Engine", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    document.head.innerHTML = "";
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
  });

  describe("mergeThemeWithDefaults", () => {
    it("preserves partial css vars without filling from defaults", ({ expect }) => {
      const merged = mergeThemeWithDefaults({
        modes: {
          dark: {
            cssVars: {
              primary: "oklch(0.5 0.1 100)"
            }
          }
        }
      });

      expect(merged.schema).toBe(5);
      expect(merged.modes.dark.cssVars.primary).toBe("oklch(0.5 0.1 100)");
      expect(merged.modes.dark.cssVars.background).toBeUndefined();
      expect(merged.modes.light.cssVars).toEqual({});
      expect(merged.metadata.id).toBe(DEFAULT_THEME.metadata.id);
    });

    it("merges metadata and per-mode extras", ({ expect }) => {
      const partial: PartialThemeV5 = {
        metadata: {
          id: "custom",
          name: "Custom"
        },
        modes: {
          light: {
            extras: {
              minecraft: {
                palette: "true-colors"
              },
              pageBackground: {
                url: "https://example.com/bg.png"
              }
            }
          }
        }
      };

      const merged = mergeThemeWithDefaults(partial);

      expect(merged.metadata.id).toBe("custom");
      expect(merged.metadata.name).toBe("Custom");
      expect(merged.metadata.author).toBe(DEFAULT_THEME.metadata.author);
      expect(merged.modes.light.extras?.minecraft?.palette).toBe("true-colors");
      expect(merged.modes.light.extras?.pageBackground?.url).toBe("https://example.com/bg.png");
      expect(merged.modes.dark.extras).toBeUndefined();
    });
  });

  describe("themeToCssRule", () => {
    it("serializes mode-scoped shadcn vars, Minecraft colors and background", ({ expect }) => {
      const rule = ThemeEngine.themeToCssRule(customTheme("test-theme"));

      expect(rule).toContain(':root[data-theme="test-theme"].dark');
      expect(rule).toContain(':root[data-theme="test-theme"].light');
      expect(rule.indexOf(':root[data-theme="test-theme"].dark')).toBeLessThan(
        rule.indexOf(':root[data-theme="test-theme"].light')
      );
      expect(rule).toContain("  --primary: oklch(0.5 0.1 100);");
      expect(rule).toContain("  --primary: oklch(0.7 0.1 100);");
      expect(rule).toContain("  --accent-3: oklch(0.6 0.1 80);");
      expect(rule).toContain("  --radius: 1rem;");
      expect(rule).toContain("  --§0: oklch(0 0 0);");
      expect(rule).toContain("  --§a: oklch(0.9 0.1 100);");
      expect(rule).toContain('  --bg-url: url("/api/image-proxy?url=https%3A%2F%2Fexample.com%2Fbg.png");');
    });

    it("uses direct URLs for first-party images", ({ expect }) => {
      const rule = ThemeEngine.themeToCssRule(
        withDarkExtras(customTheme("remote-first-party-assets"), {
          pageBackground: {
            url: "https://sky.shiiyu.moe/img/custom/user-bg.avif"
          }
        })
      );

      expect(rule).toContain('  --bg-url: url("https://sky.shiiyu.moe/img/custom/user-bg.avif");');
      expect(rule).not.toContain("/api/image-proxy");
    });

    it("moves images from the retired cupcake host to sky", ({ expect }) => {
      const rule = ThemeEngine.themeToCssRule(
        withDarkExtras(customTheme("cupcake-assets"), {
          pageBackground: {
            url: "https://cupcake.shiiyu.moe/img/custom/user-bg.avif"
          }
        })
      );

      expect(rule).toContain('  --bg-url: url("https://sky.shiiyu.moe/img/custom/user-bg.avif");');
      expect(rule).not.toContain("cupcake.shiiyu.moe");
    });

    it("omits undefined css vars", ({ expect }) => {
      const rule = ThemeEngine.themeToCssRule({
        ...customTheme("minimal-theme"),
        modes: {
          dark: {
            cssVars: {
              primary: "oklch(0.5 0.1 100)"
            }
          },
          light: {
            cssVars: {}
          }
        }
      });

      expect(rule).toContain("  --primary: oklch(0.5 0.1 100);");
      expect(rule).not.toContain("--foreground:");
    });

    it("throws for invalid theme ids", ({ expect }) => {
      expect(() => ThemeEngine.themeToCssRule(customTheme("Bad Theme"))).toThrow(
        "Cannot generate CSS for invalid theme"
      );
    });
  });

  describe("runtime stylesheet", () => {
    it.for(["https://sky.shiiyu.moe/x?a);}body{display:none}", "https://example.com/x?a);}body{display:none}"])(
      "keeps a shared theme from adding CSS rules through an image URL: %s",
      (url, { expect }) => {
        ThemeEngine.syncRuntimeThemes([withDarkExtras(customTheme("custom-a"), { pageBackground: { url } })]);

        const rules = [...(runtimeStyle()?.sheet?.cssRules ?? [])] as CSSStyleRule[];
        expect(rules.map((rule) => rule.selectorText)).toEqual([
          ':root[data-theme="custom-a"].dark',
          ':root[data-theme="custom-a"].light'
        ]);
      }
    );

    it.for(["red /*", "red /*/;}body{display:none}/*", "rgb(0 0 0"])(
      "refuses a color the browser accepts but that would swallow the next rules: %s",
      (primary, { expect }) => {
        const theme = customTheme("custom-a");
        theme.modes.dark.cssVars.primary = primary;

        expect(CSS.supports("color", primary)).toBe(true);
        expect(() => ThemeEngine.themeToCssRule(theme)).toThrow("Must be a single CSS value");
      }
    );

    it("creates and updates one managed style tag", ({ expect }) => {
      ThemeEngine.syncRuntimeThemes([customTheme("custom-a")]);
      const firstStyle = runtimeStyle();

      ThemeEngine.syncRuntimeThemes([customTheme("custom-b")]);
      const secondStyle = runtimeStyle();

      expect(firstStyle).toBeTruthy();
      expect(secondStyle).toBe(firstStyle);
      expect(document.querySelectorAll(`#${RUNTIME_THEMES_STYLE_ID}`)).toHaveLength(1);
      expect(secondStyle?.textContent).not.toContain("custom-a");
      expect(secondStyle?.textContent).toContain("custom-b");
    });

    it("excludes the CSS-defined default theme", ({ expect }) => {
      ThemeEngine.syncRuntimeThemes([DEFAULT_THEME, customTheme("custom-a")]);

      expect(runtimeStyle()?.textContent).not.toContain(':root[data-theme="default"]');
      expect(runtimeStyle()?.textContent).toContain(':root[data-theme="custom-a"].dark');
      expect(runtimeStyle()?.textContent).toContain(':root[data-theme="custom-a"].light');
    });
  });

  describe("preview", () => {
    const radius = () => getComputedStyle(document.documentElement).getPropertyValue("--radius");
    const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--accent-3");

    afterEach(() => document.documentElement.classList.remove("dark"));

    it.for(["default", "saved-theme"])("replaces the colors of the active theme: %s", (active, { expect }) => {
      document.documentElement.dataset.theme = active;
      document.documentElement.classList.add("dark");
      ThemeEngine.syncRuntimeThemes([customTheme("saved-theme")]);
      const [savedRadius, savedAccent] = [radius(), accent()];

      const draft = customTheme("draft");
      draft.modes.dark.cssVars = { radius: "3rem" };
      ThemeEngine.previewTheme(draft);
      expect(radius()).toBe("3rem");
      expect(accent()).toBe("");
      expect(document.documentElement.dataset.theme).toBe(active);

      ThemeEngine.clearPreview();
      expect([radius(), accent()]).toEqual([savedRadius, savedAccent]);
    });
  });
});
