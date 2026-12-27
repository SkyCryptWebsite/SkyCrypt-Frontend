import { inEffectRoot } from "$src/test-utils/effect-root.svelte";
import * as devalue from "devalue";
import { log } from "evlog/client";
import { flushSync, untrack } from "svelte";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { DEFAULT_THEME } from "#lib/shared/themes/defaults";
import type { ThemeV5 } from "#lib/shared/themes/schema";
import { ThemeContext } from "./themes.svelte";

function customTheme(id = "custom"): ThemeV5 {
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
          primary: "oklch(0.5 0.1 100)"
        }
      },
      light: {
        cssVars: {
          primary: "oklch(0.8 0.1 100)"
        }
      }
    }
  };
}

describe("ThemeContext", () => {
  const originalStartViewTransition = document.startViewTransition;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: originalStartViewTransition,
      writable: true
    });
  });

  it("drops persisted V3 and V4 custom themes and keeps V5 themes", ({ expect }) => {
    localStorage.setItem(
      "skycryptThemes",
      devalue.stringify([
        {
          schema: 3,
          colors: {
            icon: "oklch(0.5 0.1 100)"
          }
        },
        {
          schema: 4,
          mode: "dark",
          cssVars: { primary: "oklch(0.5 0.1 100)" },
          metadata: { ...DEFAULT_THEME.metadata, id: "legacy-custom" }
        },
        customTheme()
      ])
    );

    inEffectRoot(() => {
      const themes = new ThemeContext();
      flushSync();

      expect(themes.userThemes).toHaveLength(1);
      expect(themes.userThemes[0].metadata.id).toBe("custom");
    });
  });

  it("resets malformed persisted custom themes", ({ expect }) => {
    localStorage.setItem("skycryptThemes", JSON.stringify([customTheme()]));
    localStorage.setItem("skycryptActiveTheme", "custom");

    inEffectRoot(() => {
      const themes = new ThemeContext();
      flushSync();

      expect(themes.userThemes).toHaveLength(0);
      expect(themes.activeThemeId).toBe("default");
    });
  });

  it("falls back to default when active custom theme is missing", ({ expect }) => {
    localStorage.setItem("skycryptActiveTheme", devalue.stringify("missing-theme"));

    inEffectRoot(() => {
      const themes = new ThemeContext();
      flushSync();

      expect(themes.activeThemeId).toBe("default");
      expect(themes.activeTheme?.metadata.id).toBe("default");
    });
  });

  it("prevents saving over first-party themes", ({ expect }) => {
    inEffectRoot(() => {
      const themes = new ThemeContext();

      themes.saveTheme(customTheme("default"));

      expect(themes.userThemes).toHaveLength(0);
    });
  });

  it("ignores skipped view transition rejections when selecting a theme", async ({ expect }) => {
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();

      return {
        ready: Promise.reject(new DOMException("Transition was skipped", "AbortError")),
        finished: Promise.reject(new DOMException("Transition was skipped", "AbortError")),
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn()
      };
    });
    const warn = vi.spyOn(log, "warn").mockImplementation(() => {});

    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: startViewTransition,
      writable: true
    });

    const cleanup = $effect.root(() => {
      const themes = new ThemeContext();
      flushSync();

      untrack(() => {
        themes.saveTheme(customTheme("custom-transition"));
        themes.activeThemeId = "custom-transition";
      });
    });

    await Promise.resolve();

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();

    warn.mockRestore();
    cleanup();
  });
});
