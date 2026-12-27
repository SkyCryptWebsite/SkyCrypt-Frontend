import { inEffectRoot } from "$src/test-utils/effect-root.svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, it } from "vitest";
import type { ResourcePackConfig } from "#lib/shared/api/orval-generated";
import { readEnabledPacksCookie } from "#lib/shared/resource-packs";
import { EnabledPacksContext, reconcileEnabledPacks } from "./packs.svelte";

const packs = [
  { id: "HYPIXEL_PLUS", name: "Hypixel Plus" },
  { id: "FSR", name: "FurSky Reborn" },
  { id: "HYPIXEL_PACK", name: "Hypixel SkyBlock" }
] satisfies ResourcePackConfig[];

function clearCookie(name: string) {
  document.cookie = `${name}=; Max-Age=0; path=/`;
}

describe("EnabledPacksContext", () => {
  beforeEach(() => {
    localStorage.clear();
    clearCookie("enabledPacks");
  });

  afterEach(() => {
    localStorage.clear();
    clearCookie("enabledPacks");
  });

  it("initializes every pack in API priority order", ({ expect }) => {
    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure(packs);
      flushSync();

      expect(context.current).toEqual(["HYPIXEL_PLUS", "FSR", "HYPIXEL_PACK"]);
      expect(context.initialized).toBe(true);
      expect(context.hasChanged).toBe(false);
      expect(readEnabledPacksCookie()).toEqual(context.current);
    });
  });

  it("keeps the saved choice when the pack list comes back empty", ({ expect }) => {
    localStorage.setItem("skycryptEnabledPacks", JSON.stringify(["FSR"]));

    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure([]);
      flushSync();
      expect(context.current).toEqual(["FSR"]);
      expect(JSON.parse(localStorage.getItem("skycryptEnabledPacks")!)).toEqual(["FSR"]);
      expect(readEnabledPacksCookie()).toBeNull();

      context.configure(packs);
      expect(context.current).toEqual(["FSR"]);
    });
  });

  it("persists ordered changes and treats order as significant", ({ expect }) => {
    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure(packs);
      context.current = ["FSR", "HYPIXEL_PLUS", "HYPIXEL_PACK"];
      flushSync();

      expect(context.current).toEqual(["FSR", "HYPIXEL_PLUS", "HYPIXEL_PACK"]);
      expect(context.hasChanged).toBe(true);
      expect(JSON.parse(localStorage.getItem("skycryptEnabledPacks")!)).toEqual(context.current);
      expect(readEnabledPacksCookie()).toEqual(context.current);
    });
  });

  it("preserves an explicit empty allow-list", ({ expect }) => {
    localStorage.setItem("skycryptEnabledPacks", "[]");

    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure(packs);
      flushSync();

      expect(context.current).toEqual([]);
      expect(readEnabledPacksCookie()).toEqual([]);
    });
  });

  it("persists an explicit empty allow-list", ({ expect }) => {
    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure(packs);
      context.current = [];
      flushSync();

      expect(context.current).toEqual([]);
      expect(context.hasChanged).toBe(true);
      expect(JSON.parse(localStorage.getItem("skycryptEnabledPacks")!)).toEqual([]);
      expect(readEnabledPacksCookie()).toEqual([]);
    });
  });

  it("loads an existing enabledPacks cookie when persisted state is absent", ({ expect }) => {
    document.cookie = `enabledPacks=${encodeURIComponent(JSON.stringify(["FSR", "HYPIXEL_PLUS"]))}; path=/`;

    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure(packs);
      flushSync();

      expect(context.current).toEqual(["FSR", "HYPIXEL_PLUS"]);
    });
  });

  it("keeps new packs disabled for an existing explicit preference", ({ expect }) => {
    localStorage.setItem("skycryptEnabledPacks", JSON.stringify(["FSR"]));

    inEffectRoot(() => {
      const context = new EnabledPacksContext();

      context.configure([...packs, { id: "NEW_PACK", name: "New Pack" }]);
      flushSync();

      expect(context.current).toEqual(["FSR"]);
    });
  });

  it("removes stale and duplicate IDs without changing relative order", ({ expect }) => {
    expect(
      reconcileEnabledPacks(
        ["FSR", "REMOVED_PACK", "HYPIXEL_PLUS", "FSR"],
        packs.flatMap((pack) => (pack.id ? [pack.id] : []))
      )
    ).toEqual(["FSR", "HYPIXEL_PLUS"]);
  });
});
