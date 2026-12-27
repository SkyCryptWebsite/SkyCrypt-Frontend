import { createRequestLogger, log } from "evlog";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getLeaderboard,
  getProfileStats,
  getSavedProfileStats,
  getSelectedProfileEmbed,
  getSelectedProfileStats
} from "./skycrypt-api.remote";

const event = vi.hoisted(() => ({ isDataRequest: false, locals: {} as App.Locals }));
const api = vi.hoisted(() => ({
  getLeaderboard: vi.fn(),
  getProfileStats: vi.fn(),
  getSelectedProfileEmbed: vi.fn(),
  getSelectedProfileStats: vi.fn()
}));

vi.mock("$app/server", () => {
  const remote = (...args: unknown[]) =>
    Object.assign(args.find((arg) => typeof arg === "function") as object, { __: { type: "query" } });
  return { query: Object.assign(remote, { batch: remote }), prerender: remote, getRequestEvent: () => event };
});
vi.mock("#lib/shared/api/orval-generated", () => api);

const uuid = "tiltedhoney";
const fetchedAt = "2026-12-27T15:41:00Z";
const answer = (headers?: HeadersInit) => ({ status: 200, data: { username: uuid }, headers: new Headers(headers) });

beforeEach(() => {
  event.locals.log = createRequestLogger({ path: "/stats/a" });
  event.isDataRequest = false;
});

it("logs every failed backend call on the request's own event, at the level of the worst one", async () => {
  api.getSelectedProfileStats.mockRejectedValue(new Error("connection refused"));
  api.getSelectedProfileEmbed.mockResolvedValue({ status: 404, data: { code: "PLAYER_NOT_FOUND", detail: "gone" } });

  await expect(getSelectedProfileStats({ uuid })).rejects.toMatchObject({ status: 503 });
  await expect(getSelectedProfileEmbed({ uuid })).rejects.toMatchObject({ status: 404 });

  expect(event.locals.log.emit()).toMatchObject({
    level: "error",
    backend: {
      "Profile Stats": { error: { message: "connection refused" } },
      "Embed Data": { status: 404, code: "PLAYER_NOT_FOUND", detail: "gone" }
    }
  });
});

it("logs a missing player as a warning", async () => {
  api.getSelectedProfileEmbed.mockResolvedValue({ status: 404, data: { code: "PLAYER_NOT_FOUND" } });
  await expect(getSelectedProfileEmbed({ uuid })).rejects.toMatchObject({ status: 404 });
  expect(event.locals.log.emit()).toMatchObject({ level: "warn" });
});

it("logs a failure on its own when the page streams it after the request's event was sent", async () => {
  const warn = vi.spyOn(log, "warn").mockReturnValue();
  event.isDataRequest = true;
  event.locals.log.emit();
  api.getSelectedProfileEmbed.mockResolvedValue({ status: 404, data: { code: "PLAYER_NOT_FOUND", detail: "gone" } });
  await expect(getSelectedProfileEmbed({ uuid })).rejects.toMatchObject({ status: 404 });
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({
      path: "/stats/a",
      backend: { "Embed Data": { status: 404, code: "PLAYER_NOT_FOUND", detail: "gone" } }
    })
  );
});

describe("getLeaderboard", () => {
  // The mock returns the function itself, which SvelteKit calls with every board asked for at the same time.
  const batch = getLeaderboard as unknown as (
    boards: { leaderboard: string }[]
  ) => Promise<(_: unknown, i: number) => unknown>;

  it("lets one board fail without the others", async () => {
    api.getLeaderboard.mockImplementation(async (id: string) =>
      id === "gone" ? { status: 404, data: { code: "UNKNOWN_LEADERBOARD" } } : { status: 200, data: { id } }
    );
    const result = await batch([{ leaderboard: "gone" }, { leaderboard: "networth" }]);
    expect(() => result(null, 0)).toThrow(expect.objectContaining({ status: 404 }));
    expect(result(null, 1)).toEqual({ id: "networth" });
  });

  it("refuses a large batch, as every board is a backend call", async () => {
    api.getLeaderboard.mockClear();
    const boards = Array.from({ length: 50 }, () => ({ leaderboard: "networth" }));
    await expect(batch(boards)).rejects.toMatchObject({ status: 400 });
    expect(api.getLeaderboard).not.toHaveBeenCalled();
  });
});

it("says how old the stats are when the backend couldn't reach Hypixel", async () => {
  api.getProfileStats.mockResolvedValue(answer({ "X-SkyCrypt-Stale": fetchedAt }));
  api.getSelectedProfileStats.mockResolvedValue(answer({ "X-SkyCrypt-Stale": fetchedAt }));
  expect(await getProfileStats({ uuid, profileId: "Apple" })).toEqual({ username: uuid, staleSince: fetchedAt });
  expect(await getSelectedProfileStats({ uuid })).toEqual({ username: uuid, staleSince: fetchedAt });
});

it("says nothing about current stats, or about saved ones the page asked for", async () => {
  api.getSelectedProfileStats.mockResolvedValue(answer());
  expect((await getSelectedProfileStats({ uuid })).staleSince).toBeNull();

  api.getSelectedProfileStats.mockResolvedValue(answer({ "X-SkyCrypt-Stale": fetchedAt }));
  expect(await getSavedProfileStats({ uuid })).not.toHaveProperty("staleSince");
});
