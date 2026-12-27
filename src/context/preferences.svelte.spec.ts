import { inEffectRoot } from "$src/test-utils/effect-root.svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { sections } from "#lib/sections/constants";
import type { SectionID } from "#lib/sections/types";
import { PreferencesContext } from "./preferences.svelte";

describe("PreferencesContext Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.performance;
    delete document.documentElement.dataset.rainbow;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (() => ({}) as WebGL2RenderingContext) as unknown as typeof HTMLCanvasElement.prototype.getContext
    );
  });

  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.performance;
    delete document.documentElement.dataset.rainbow;
    vi.restoreAllMocks();
  });

  describe("PersistedState localStorage", () => {
    it("persists sectionOrder to localStorage", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        prefs.sectionOrder = [sections[1], sections[0], sections[2]];
        flushSync();

        const stored = localStorage.getItem("skycryptPreferences");
        expect(stored).toBeTruthy();
        const parsed = JSON.parse(stored!);
        expect(parsed.sectionOrder).toHaveLength(sections.length);
        expect(parsed.sectionOrder[0].id).toBe(sections[1].id);
        expect(parsed.sectionOrder[1].id).toBe(sections[0].id);
        expect(parsed.sectionOrder[2].id).toBe(sections[2].id);
      });
    });
  });

  describe("sectionOrder Setter Validation", () => {
    it("filters out invalid section IDs", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const invalid = { id: 999, name: "Invalid" as any };
        prefs.sectionOrder = [sections[0], invalid, sections[1]];
        flushSync();

        expect(prefs.sectionOrder).toHaveLength(sections.length);
        expect(prefs.sectionOrder[0].id).toBe(sections[0].id);
        expect(prefs.sectionOrder[1].id).toBe(sections[1].id);
      });
    });
  });

  describe("rainbowEnchantments document.dataset", () => {
    it("updates document.dataset on toggle", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        prefs.rainbowEnchantments = true;
        flushSync();
        const first = document.documentElement.dataset.rainbow;

        prefs.rainbowEnchantments = false;
        flushSync();
        const second = document.documentElement.dataset.rainbow;

        prefs.rainbowEnchantments = true;
        flushSync();
        const third = document.documentElement.dataset.rainbow;

        expect(first).toBe("true");
        expect(second).toBe("false");
        expect(third).toBe("true");
      });
    });

    it("applies rainbow setting on construction via $effect.pre", ({ expect }) => {
      localStorage.setItem(
        "skycryptPreferences",
        JSON.stringify({
          sectionOrder: sections,
          performanceMode: false,
          keybind: "/",
          showGlint: true,
          rainbowEnchantments: true,
          mctooltip: false
        })
      );

      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        flushSync();
        expect(document.documentElement.dataset.rainbow).toBe("true");
        expect(prefs.rainbowEnchantments).toBe(true);
      });
    });
  });

  describe("performanceMode document.dataset", () => {
    it("updates document.dataset on toggle", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        prefs.performanceMode = true;
        flushSync();
        const first = document.documentElement.dataset.performance;

        prefs.performanceMode = false;
        flushSync();
        const second = document.documentElement.dataset.performance;

        prefs.performanceMode = true;
        flushSync();
        const third = document.documentElement.dataset.performance;

        expect(first).toBe("true");
        expect(second).toBe("false");
        expect(third).toBe("true");
      });
    });

    it("applies performance setting on construction via $effect.pre", ({ expect }) => {
      localStorage.setItem(
        "skycryptPreferences",
        JSON.stringify({
          sectionOrder: sections,
          performanceMode: true,
          keybind: "/",
          showGlint: true,
          rainbowEnchantments: false,
          mctooltip: false
        })
      );

      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        flushSync();
        expect(document.documentElement.dataset.performance).toBe("true");
        expect(prefs.performanceMode).toBe(true);
      });
    });
  });

  describe("graphics acceleration lock", () => {
    beforeEach(() => {
      vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    });

    it("forces Performance Mode without overwriting the saved preference", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        flushSync();

        expect(prefs.performanceModeForced).toBe(true);
        expect(prefs.performanceMode).toBe(true);
        expect(document.documentElement.dataset.performance).toBe("true");
        expect(JSON.parse(localStorage.getItem("skycryptPreferences")!).performanceMode).toBe(false);
      });
    });

    it("ignores attempts to disable a forced Performance Mode", ({ expect }) => {
      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        prefs.performanceMode = false;
        flushSync();

        expect(prefs.performanceMode).toBe(true);
        expect(document.documentElement.dataset.performance).toBe("true");
      });
    });
  });

  describe("Migration via loadOldSettings", () => {
    it("migrates sectionOrderPreferences from old storage key", ({ expect }) => {
      const oldOrder: SectionID[] = [sections[2], sections[1], sections[0]];
      localStorage.setItem("sectionOrderPreferences", JSON.stringify(oldOrder));

      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        flushSync();
        expect(prefs.sectionOrder[0].id).toBe(sections[2].id);
        expect(localStorage.getItem("sectionOrderPreferences")).toBeNull();
      });
    });

    it("migrates multiple old settings at once", ({ expect }) => {
      localStorage.setItem("performanceMode", "true");
      localStorage.setItem("keybind", "x");
      localStorage.setItem("rainbowEnchantments", JSON.stringify(true));

      inEffectRoot(() => {
        const prefs = new PreferencesContext();

        flushSync();
        expect(prefs.performanceMode).toBe(true);
        expect(prefs.keybind).toBe("x");
        expect(prefs.rainbowEnchantments).toBe(true);

        expect(localStorage.getItem("performanceMode")).toBeNull();
        expect(localStorage.getItem("keybind")).toBeNull();
        expect(localStorage.getItem("rainbowEnchantments")).toBeNull();
      });
    });
  });

  describe("festive", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("stays on from December 23 to 26 even when turned off", ({ expect }) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2026, 11, 24, 12));
      inEffectRoot(() => {
        const prefs = new PreferencesContext();
        prefs.festive = false;
        flushSync();
        expect(prefs.festive).toBe(true);
        expect(prefs.festiveForced).toBe(true);
      });
    });

    it("can be turned off outside the forced days", ({ expect }) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2026, 11, 10, 12));
      inEffectRoot(() => {
        const prefs = new PreferencesContext();
        prefs.festive = false;
        flushSync();
        expect(prefs.festive).toBe(false);
      });
    });
  });
});
