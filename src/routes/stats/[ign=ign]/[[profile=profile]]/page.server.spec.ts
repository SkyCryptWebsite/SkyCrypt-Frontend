import { beforeEach, expect, it, vi } from "vitest";
import { load } from "./+page.server";

const api = vi.hoisted(() => ({
  getProfileEmbed: vi.fn(),
  getProfileStats: vi.fn(),
  getSelectedProfileEmbed: vi.fn(),
  getSelectedProfileStats: vi.fn()
}));

vi.mock("#lib/shared/api/skycrypt-api.remote", () => api);

const embed = { username: "tiltedhoney" };
const open = (isDataRequest: boolean) =>
  load({ params: { ign: "tiltedhoney" }, isDataRequest } as unknown as Parameters<typeof load>[0]);

beforeEach(() => {
  vi.resetAllMocks();
  api.getSelectedProfileEmbed.mockResolvedValue(embed);
  api.getSelectedProfileStats.mockResolvedValue({});
});

it("fetches the stats beside the embed, not after it", async () => {
  api.getSelectedProfileEmbed.mockReturnValue(new Promise(() => {}));
  void open(false);
  await Promise.resolve();
  expect(api.getSelectedProfileStats).toHaveBeenCalledWith({ uuid: "tiltedhoney" });
});

it("still opens the page when only the stats fail", async () => {
  api.getSelectedProfileStats.mockRejectedValue(new Error("backend down"));
  expect(await open(false)).toEqual({ embed, statsLoaded: false });
});

it("leaves the stats to the browser on in-app navigation", async () => {
  await open(true);
  expect(api.getSelectedProfileStats).not.toHaveBeenCalled();
});
