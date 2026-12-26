import { beforeEach, expect, it, vi } from "vitest";
import { load } from "./+page.server";

const api = vi.hoisted(() => ({
  getProfileEmbed: vi.fn(),
  getSavedProfileStats: vi.fn(),
  getSelectedProfileEmbed: vi.fn()
}));

vi.mock("#lib/shared/api/skycrypt-api.remote", () => api);

const embed = { username: "tiltedhoney" };
const open = (isDataRequest: boolean) =>
  load({ params: { ign: "tiltedhoney" }, isDataRequest } as unknown as Parameters<typeof load>[0]);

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
