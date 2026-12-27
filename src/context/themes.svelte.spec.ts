import * as devalue from "devalue";
import { log } from "evlog/client";
import { flushSync, untrack } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_THEME } from "#lib/shared/themes/defaults";
import { RUNTIME_THEMES_STYLE_ID } from "#lib/shared/themes/engine";
import type { ThemeV5 } from "#lib/shared/themes/schema";
import { ThemeContext } from "./themes.svelte";

function customTheme(id = "custom", name = "Custom Theme"): ThemeV5 {
  return {
    ...DEFAULT_THEME,
    metadata: {
      ...DEFAULT_THEME.metadata,
      id,
      name,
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

const store = (themes: unknown[]) => localStorage.setItem("skycryptThemes", devalue.stringify(themes));
const savedNames = (themes: ThemeContext) => themes.userThemes.map((theme) => theme.metadata.name);

describe("ThemeContext", () => {
  const originalStartViewTransition = document.startViewTransition;
  let cleanup: (() => void) | undefined;

  function createThemes() {
    let themes!: ThemeContext;
    cleanup = $effect.root(() => {
      themes = untrack(() => new ThemeContext());
    });
    flushSync();
    return themes;
  }

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    document.getElementById(RUNTIME_THEMES_STYLE_ID)?.remove();
    localStorage.clear();
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: originalStartViewTransition,
      writable: true
    });
  });

  it("drops persisted V3 and V4 custom themes and keeps V5 themes", async () => {
    store([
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
    ]);
    localStorage.setItem("skycryptActiveTheme", "custom");

    const themes = createThemes();

    await vi.waitFor(() => expect(savedNames(themes)).toEqual(["Custom Theme"]));
    expect(devalue.parse(localStorage.getItem("skycryptThemes")!)).toHaveLength(1);
    expect(themes.activeThemeId).toBe("custom");
  });

  it("resets malformed persisted custom themes", async () => {
    localStorage.setItem("skycryptThemes", JSON.stringify([customTheme()]));
    localStorage.setItem("skycryptActiveTheme", "custom");

    const themes = createThemes();

    await vi.waitFor(() => expect(themes.activeThemeId).toBe("default"));
    expect(themes.userThemes).toHaveLength(0);
  });

  it("falls back to default when active custom theme is missing", () => {
    localStorage.setItem("skycryptActiveTheme", devalue.stringify("missing-theme"));

    const themes = createThemes();

    expect(themes.activeThemeId).toBe("default");
    expect(themes.activeTheme?.metadata.id).toBe("default");
  });

  it("applies the first theme that another tab saves", async () => {
    const themes = createThemes();

    store([customTheme("from-other-tab")]);
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "skycryptThemes",
        newValue: localStorage.getItem("skycryptThemes"),
        storageArea: localStorage
      })
    );

    await vi.waitFor(() => expect(savedNames(themes)).toEqual(["Custom Theme"]));
    await vi.waitFor(() =>
      expect(document.getElementById(RUNTIME_THEMES_STYLE_ID)?.textContent).toContain("from-other-tab")
    );
  });

  it("refuses to save over first-party themes", async () => {
    const themes = createThemes();

    await expect(themes.saveTheme(customTheme("default"))).rejects.toThrow();

    expect(themes.userThemes).toHaveLength(0);
  });

  it("gives an imported theme its own id when another theme here has it", async () => {
    store([customTheme("shared", "My version")]);
    const themes = createThemes();

    const id = await themes.importTheme(customTheme("shared", "Shared version"));
    const fromDefault = await themes.importTheme(customTheme("default", "Unsaved draft"));

    expect(savedNames(themes)).toEqual(["My version", "Shared version", "Unsaved draft"]);
    expect(new Set([id, fromDefault, "shared", "default"]).size).toBe(4);
  });

  it("imports the same theme only once", async () => {
    const themes = createThemes();

    const id = await themes.importTheme(customTheme("default"));

    expect(await themes.importTheme(customTheme("default"))).toBe(id);
    expect(themes.userThemes).toHaveLength(1);
  });

  it("ignores skipped view transition rejections when selecting a theme", async () => {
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

    const themes = createThemes();
    await themes.saveTheme(customTheme("custom-transition"));
    themes.activeThemeId = "custom-transition";

    await Promise.resolve();

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();

    warn.mockRestore();
  });
});
