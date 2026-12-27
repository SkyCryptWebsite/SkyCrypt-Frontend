import { inEffectRoot } from "$src/test-utils/effect-root.svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, it } from "vitest";
import { RecentSearchesContext } from "./searches.svelte";

describe("RecentSearchesContext", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("keeps the five latest players, newest first and without duplicates", ({ expect }) => {
    inEffectRoot(() => {
      const context = new RecentSearchesContext();
      for (const ign of ["a", "b", "c", "d", "e", "f", "C"]) context.add({ ign });
      flushSync();

      expect(context.current.map((search) => search.ign)).toEqual(["C", "f", "e", "d", "b"]);
      expect(JSON.parse(localStorage.getItem("skycryptRecentSearches")!)).toHaveLength(5);
    });
  });
});
