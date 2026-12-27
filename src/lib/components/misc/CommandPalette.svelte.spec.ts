import { goto } from "$app/navigation";
import { error } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import CommandPalette from "./CommandPalette.svelte";

const { recent, favorites } = vi.hoisted(() => ({
  recent: [] as { ign: string }[],
  favorites: [] as { ign: string }[]
}));

vi.mock("$ctx", () => {
  const internalState = $state({ openCommand: true });
  return {
    getInternalState: () => internalState,
    getPreferences: () => ({ performanceMode: false }),
    getFavorites: () => ({ current: favorites }),
    getRecentSearches: () => ({ current: recent, add: vi.fn() })
  };
});
vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  resolveUuidByUsername: async ({ username }: { username: string }) =>
    username === "Known" ? { username, uuid: "abc" } : error(404, "Player not found")
}));

const input = () => page.getByPlaceholder("Type a command or search...");
const selected = () =>
  page
    .getByRole("option", { includeHidden: true })
    .elements()
    .filter((option) => option.ariaSelected === "true")
    // The avatar's initials come before the name.
    .map((option) => option.textContent?.trim().split(" ").at(-1));

describe("CommandPalette", () => {
  beforeEach(async () => {
    recent.length = favorites.length = 0;
    vi.mocked(goto).mockClear();
    const { getInternalState } = await import("$ctx");
    getInternalState().openCommand = true;
  });

  it("shows a failed search while other items still match", async () => {
    await render(CommandPalette);

    await input().fill("mode");
    await page.getByRole("option", { name: "Search for mode" }).click();

    await expect.element(page.getByRole("alert")).toHaveTextContent("Player not found");
    await expect.element(page.getByRole("option", { name: "Toggle Performance Mode" })).toBeVisible();
  });

  it.for([
    ["Known/Cucumber", "/stats/Known/Cucumber"],
    ["550e8400e29b41d4a716446655440000", "/stats/550e8400e29b41d4a716446655440000"]
  ])("opens %s", async ([search, url]) => {
    await render(CommandPalette);

    await input().fill(search);
    await page.getByRole("option", { name: `Search for ${search}` }).click();

    await vi.waitFor(() => expect(goto).toHaveBeenCalledExactlyOnceWith(url));
  });

  it("starts empty again after a search", async () => {
    await render(CommandPalette);
    await input().fill("Known");
    await page.getByRole("option", { name: "Search for Known" }).click();
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

    const { getInternalState } = await import("$ctx");
    getInternalState().openCommand = true;

    await expect.element(input()).toHaveValue("");
  });

  it("reaches every item when a favorite is also a recent search", async () => {
    recent.push({ ign: "Alice" }, { ign: "Bob" });
    favorites.push({ ign: "Alice" }, { ign: "Carol" });
    await render(CommandPalette);
    await input().click();

    const visited = [];
    for (let i = 0; i < 4; i++) {
      await vi.waitFor(() => expect(selected()).toHaveLength(1));
      visited.push(selected()[0]);
      await userEvent.keyboard("{ArrowDown}");
    }

    expect(visited).toEqual(["Alice", "Bob", "Alice", "Carol"]);
  });
});
