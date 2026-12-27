import { beforeEach, expect, it, onTestFinished, vi } from "vitest";
import { load } from "./+page.server";

const api = vi.hoisted(() => ({
  getProfileEmbed: vi.fn(),
  getSavedProfileStats: vi.fn(),
  getSelectedProfileEmbed: vi.fn()
}));

vi.mock("#lib/shared/api/skycrypt-api.remote", () => api);

const embed = { username: "tiltedhoney" };
const setHeaders = vi.fn();
const open = (isDataRequest: boolean, headers = {}) =>
  load({
    params: { ign: "tiltedhoney" },
    isDataRequest,
    request: new Request("https://sky.shiiyu.moe/stats/tiltedhoney", { headers }),
    setHeaders
  } as unknown as Parameters<typeof load>[0]);

const CHROME = { "sec-fetch-dest": "document", "user-agent": "Mozilla/5.0 Chrome/150.0.0.0 Safari/537.36" };
/** Opens the page while the embed takes a minute. */
async function openWithSlowEmbed(headers: Record<string, string>) {
  vi.useFakeTimers();
  onTestFinished(() => void vi.useRealTimers());
  api.getSelectedProfileEmbed.mockReturnValue(
    new Promise((resolve) => {
      setTimeout(resolve, 60_000, embed);
    })
  );
  const done = vi.fn();
  const page = Promise.resolve(open(false, headers)).then((data) => {
    done();
    return data;
  });
  await vi.advanceTimersByTimeAsync(5000);
  const waited = done.mock.calls.length === 0;
  await vi.advanceTimersByTimeAsync(60_000);
  return { waited, data: await page };
}

beforeEach(() => {
  vi.resetAllMocks();
  api.getSelectedProfileEmbed.mockResolvedValue(embed);
  api.getSavedProfileStats.mockResolvedValue({});
});

it("fetches the stats beside the embed, not after it", async () => {
  api.getSelectedProfileEmbed.mockReturnValue(new Promise(() => {}));
  void open(false);
  await Promise.resolve();
  expect(api.getSavedProfileStats).toHaveBeenCalledWith({ uuid: "tiltedhoney" });
});

it("still opens the page when only the stats fail", async () => {
  api.getSavedProfileStats.mockRejectedValue(new Error("backend down"));
  expect(await open(false)).toEqual({ embed, statsLoaded: false });
});

it("leaves the stats to the browser on in-app navigation", async () => {
  await open(true);
  expect(api.getSavedProfileStats).not.toHaveBeenCalled();
});

it("waits for the stats when the embed fails, so both errors reach the request's log", async () => {
  api.getSelectedProfileEmbed.mockRejectedValue(new Error("backend down"));
  const stats = Promise.withResolvers<never>();
  api.getSavedProfileStats.mockReturnValue(stats.promise);
  const failed = vi.fn();
  const page = Promise.resolve(open(false)).catch(failed);
  await new Promise((resolve) => setTimeout(resolve));
  expect(failed).not.toHaveBeenCalled();
  stats.reject(new Error("backend down"));
  await page;
  expect(failed).toHaveBeenCalled();
});

it("sends a visitor the page when only the link preview is slow, and keeps it out of the shared cache", async () => {
  const { waited, data } = await openWithSlowEmbed(CHROME);
  expect(waited).toBe(false);
  expect(data).toEqual({ embed: expect.any(Promise), statsLoaded: true });
  expect(setHeaders).toHaveBeenCalledWith(expect.objectContaining({ "cache-control": "private, no-store" }));
});

it.each([
  ["Discord", { "user-agent": "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)" }],
  [
    "iMessage",
    { ...CHROME, "user-agent": "Mozilla/5.0 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0" }
  ],
  ["a crawler Cloudflare knows", { ...CHROME, "x-verified-bot": "true" }]
])("waits for the link preview for %s", async (_, headers) => {
  const { waited, data } = await openWithSlowEmbed(headers);
  expect(waited).toBe(true);
  expect(data).toEqual({ embed, statsLoaded: true });
  expect(setHeaders).not.toHaveBeenCalled();
});

it("still answers a visitor's unknown player with the lookup's error", async () => {
  api.getSelectedProfileEmbed.mockReturnValue(
    new Promise((_, reject) => {
      setTimeout(reject, 1500, new Error("Player not found"));
    })
  );
  api.getSavedProfileStats.mockRejectedValue(new Error("Player not found"));
  await expect(Promise.resolve(open(false, CHROME))).rejects.toThrow("Player not found");
});
