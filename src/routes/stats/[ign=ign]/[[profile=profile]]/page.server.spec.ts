import { beforeEach, expect, it, vi } from "vitest";
import { load } from "./+page.server";

const embeds = vi.hoisted(() => ({ getProfileEmbed: vi.fn(), getSelectedProfileEmbed: vi.fn() }));

vi.mock("#lib/shared/api/skycrypt-api.remote", () => embeds);

const open = (headers: Record<string, string>, isDataRequest = false) =>
  load({
    params: { ign: "tiltedhoney" },
    isDataRequest,
    request: new Request("https://sky.shiiyu.moe/stats/tiltedhoney", { headers })
  } as unknown as Parameters<typeof load>[0]);

beforeEach(() => {
  embeds.getSelectedProfileEmbed.mockReset().mockResolvedValue({ username: "tiltedhoney" });
});

it("doesn't make visitors wait for the embed", async () => {
  expect(await open({ "sec-fetch-dest": "document", "user-agent": "Mozilla/5.0 Firefox/150.0" })).toEqual({
    embed: null
  });
  expect(await open({ "sec-fetch-dest": "empty" }, true)).toEqual({ embed: null });
  expect(embeds.getSelectedProfileEmbed).not.toHaveBeenCalled();
});

it("still gives crawlers the embed", async () => {
  expect(await open({ "user-agent": "Mozilla/5.0 (compatible; Discordbot/2.0)" })).toEqual({
    embed: { username: "tiltedhoney" }
  });
});
