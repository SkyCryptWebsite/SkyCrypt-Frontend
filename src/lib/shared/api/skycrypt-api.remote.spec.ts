import { expect, it, vi } from "vitest";
import { getProfileStats, getSavedProfileStats, getSelectedProfileStats } from "./skycrypt-api.remote";

const api = vi.hoisted(() => ({ getProfileStats: vi.fn(), getSelectedProfileStats: vi.fn() }));

vi.mock("$app/server", () => {
  const remote = (...args: unknown[]) =>
    Object.assign(args.find((arg) => typeof arg === "function") as object, { __: { type: "query" } });
  return { query: Object.assign(remote, { batch: remote }), prerender: remote };
});
vi.mock("#lib/shared/api/orval-generated", () => api);

const uuid = "tiltedhoney";
const fetchedAt = "2026-12-27T15:41:00Z";
const answer = (headers?: HeadersInit) => ({ status: 200, data: { username: uuid }, headers: new Headers(headers) });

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
