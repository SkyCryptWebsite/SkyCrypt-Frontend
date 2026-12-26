import { error } from "@sveltejs/kit";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import CommandPalette from "./CommandPalette.svelte";

vi.mock("$ctx", () => ({
  getInternalState: () => ({ openCommand: true }),
  getPreferences: () => ({ performanceMode: false }),
  getFavorites: () => ({ current: [] }),
  getRecentSearches: () => ({ current: [], add: vi.fn() })
}));
vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  resolveUuidByUsername: async () => error(404, "Player not found")
}));

describe("CommandPalette", () => {
  it("shows a failed search while other items still match", async () => {
    await render(CommandPalette);

    await page.getByPlaceholder("Type a command or search...").fill("mode");
    await page.getByRole("option", { name: "Search for mode" }).click();

    await expect.element(page.getByRole("alert")).toHaveTextContent("Player not found");
    await expect.element(page.getByRole("option", { name: "Toggle Performance Mode" })).toBeVisible();
  });
});
