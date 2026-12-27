import { render } from "svelte/server";
import { expect, it, vi } from "vitest";
import LeaderboardsPreview from "./LeaderboardsPreview.svelte";

vi.mock("$ctx", () => ({ getPreferences: () => ({ performanceMode: false }) }));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  getLeaderboard: async ({ leaderboard }: { leaderboard: string }) => {
    if (leaderboard === "networth") throw new Error("unavailable");
    return { leaderboard: { id: leaderboard, name: `Board ${leaderboard}` } };
  }
}));

it("still shows the other boards when one can't be loaded", async () => {
  const { body } = await render(LeaderboardsPreview);
  expect(body).toContain("Board skyblock_level");
  expect(body).toContain("Show leaderboards 7 to 8");
});
