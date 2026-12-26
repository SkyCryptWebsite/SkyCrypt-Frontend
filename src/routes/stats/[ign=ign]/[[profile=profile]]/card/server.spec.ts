import { readFile } from "node:fs/promises";
import {
  getCombinedProfileStats,
  getProfileNetworth,
  getSelectedProfileStats
} from "$src/lib/shared/api/skycrypt-api.remote";
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./+server";

vi.mock("node:fs/promises", { spy: true });
vi.mock("$src/lib/shared/api/skycrypt-api.remote", () => ({
  getSelectedProfileStats: vi.fn().mockRejectedValue(new Error("backend down")),
  getProfileNetworth: vi.fn(),
  getCombinedProfileStats: vi.fn()
}));

afterEach(() => vi.restoreAllMocks());

function getCard() {
  const url = new URL("http://localhost/stats/tiltedhoney/card");
  return Promise.resolve(
    GET({ params: { ign: "tiltedhoney" }, url, request: new Request(url) } as unknown as Parameters<typeof GET>[0])
  );
}

// This has to run first: the images stay loaded for the tests after it.
it("reads its fonts and images again after a failed read", async () => {
  vi.mocked(readFile).mockRejectedValueOnce(new Error("too many open files"));
  await expect(getCard()).rejects.toThrow("too many open files");
  expect((await getCard()).status).toBe(200);
});

it("draws the error card without downloading its own fonts and images", async () => {
  const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  const response = await getCard();

  expect(response.status).toBe(200);
  expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps its render slot until every backend call has ended", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  const profile = { uuid: "uuid", profile_id: "id" } as Awaited<ReturnType<typeof getSelectedProfileStats>>;
  vi.mocked(getSelectedProfileStats).mockResolvedValueOnce(profile);
  vi.mocked(getProfileNetworth).mockRejectedValueOnce(new Error("backend down"));
  const combined = Promise.withResolvers<never>();
  vi.mocked(getCombinedProfileStats).mockReturnValueOnce(
    combined.promise as unknown as ReturnType<typeof getCombinedProfileStats>
  );

  const finished = vi.fn();
  const card = getCard().then(finished);
  await vi.waitFor(() => expect(getCombinedProfileStats).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(finished).not.toHaveBeenCalled();

  combined.reject(new Error("backend down"));
  await card;
  expect(finished).toHaveBeenCalled();
});
