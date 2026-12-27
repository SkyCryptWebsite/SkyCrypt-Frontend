import { render } from "svelte/server";
import { expect, it, vi } from "vitest";
import Page from "./+page.svelte";

const unavailable = vi.hoisted(() => () => Promise.reject(new Error("unavailable")));

vi.mock("$ctx", () => ({
  getFavorites: () => ({ current: [] }),
  getInternalState: () => ({}),
  getPreferences: () => ({ performanceMode: false }),
  getRecentSearches: () => ({})
}));
vi.mock("$routes/contributors.remote", () => ({ getContributors: () => Promise.resolve([]) }));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  getLeaderboard: unavailable,
  resolveUuidByUsername: unavailable
}));
vi.mock("#lib/shared/newsroom.remote", () => ({ listPosts: unavailable }));

it("renders without leaderboards or news, as any boundary error would become the page's status", async () => {
  const transformError = vi.fn(() => ({ status: 500, message: "" }));
  const { body } = await render(Page, { transformError });

  expect(transformError).not.toHaveBeenCalled();
  expect(body).toContain("Enter username");
});
