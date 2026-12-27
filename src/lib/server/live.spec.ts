import { afterEach, describe, expect, it, vi } from "vitest";
import { publish, watch } from "./live";

const first = async <T>(generator: AsyncGenerator<T>) => {
  const { value } = await generator.next();
  await generator.return(undefined);
  return value;
};

describe("watch", () => {
  afterEach(() => {
    vi.useRealTimers();
    publish("banners");
  });

  it("shares one load across clients until a publish", async () => {
    const load = vi.fn(async () => load.mock.calls.length);
    expect(await first(watch("banners", load))).toBe(1);
    expect(await first(watch("banners", load))).toBe(1);
    publish("banners");
    expect(await first(watch("banners", load))).toBe(2);
  });

  it("keeps keys apart and reloads after the TTL", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "posts");
    await first(watch("banners", load, "a"));
    await first(watch("banners", load, "b"));
    expect(load).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60_001);
    await first(watch("banners", load, "a"));
    expect(load).toHaveBeenCalledTimes(3);
  });

  // Regression: a watcher waiting for the next publish ignored return(), leaking every disconnected client.
  it("stops a watcher waiting for a publish when its signal aborts", async () => {
    const controller = new AbortController();
    const generator = watch("banners", async () => "ok", "abort", controller.signal);
    await generator.next();
    const waiting = generator.next();
    controller.abort();
    await expect(waiting).resolves.toEqual({ done: true, value: undefined });
  });

  // Regression: a publish during the first load was lost, so the visitor kept the old value until the next one.
  it("sends a change published before the client asks for the next value", async () => {
    let value = "old";
    const generator = watch("banners", async () => value, "early");
    const loading = generator.next();
    value = "new";
    publish("banners");
    await loading;
    await expect(generator.next()).resolves.toEqual({ done: false, value: "new" });
    await generator.return(undefined);
  });

  it("does not cache a failed load", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue("ok");
    await expect(first(watch("banners", load))).rejects.toThrow("db down");
    expect(await first(watch("banners", load))).toBe("ok");
  });
});
