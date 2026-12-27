import { createRequestLogger, log } from "evlog";
import { beforeEach, expect, it, vi } from "vitest";
import { getSelectedProfileEmbed, getSelectedProfileStats } from "./skycrypt-api.remote";

const event = vi.hoisted(() => ({ isDataRequest: false, locals: {} as App.Locals }));
const api = vi.hoisted(() => ({ getSelectedProfileEmbed: vi.fn(), getSelectedProfileStats: vi.fn() }));

vi.mock("$app/server", () => {
  const remote = (...args: unknown[]) =>
    Object.assign(args.find((arg) => typeof arg === "function") as object, { __: { type: "query" } });
  return { query: remote, prerender: remote, getRequestEvent: () => event };
});
vi.mock("#lib/shared/api/orval-generated", () => api);

const uuid = "tiltedhoney";

beforeEach(() => {
  event.locals.log = createRequestLogger({ path: "/stats/a" });
  event.isDataRequest = false;
});

it("logs every failed backend call on the request's own event, at the level of the worst one", async () => {
  api.getSelectedProfileStats.mockRejectedValue(new Error("connection refused"));
  api.getSelectedProfileEmbed.mockResolvedValue({ status: 404, data: { code: "PLAYER_NOT_FOUND", detail: "gone" } });

  await expect(getSelectedProfileStats({ uuid })).rejects.toMatchObject({ status: 500 });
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
