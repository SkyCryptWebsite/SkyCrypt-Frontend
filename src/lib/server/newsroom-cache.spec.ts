import { afterEach, describe, expect, it, vi } from "vitest";
import { cached, invalidate } from "./newsroom-cache";

describe("cached", () => {
  afterEach(() => {
    vi.useRealTimers();
    invalidate("banners");
    invalidate("posts");
  });

  it("shares one load across visitors until the data changes", async () => {
    const load = vi.fn(async () => load.mock.calls.length);
    expect(await cached("banners", load)).toBe(1);
    expect(await cached("banners", load)).toBe(1);
    invalidate("posts");
    expect(await cached("banners", load)).toBe(1);
    invalidate("banners");
    expect(await cached("banners", load)).toBe(2);
  });

  it("loads again after a minute", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "posts");
    await cached("posts", load);
    vi.advanceTimersByTime(60_001);
    await cached("posts", load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("drops a load that was still running when the data changed", async () => {
    let finish = (_: string) => {};
    const slow = cached("banners", () => new Promise<string>((resolve) => (finish = resolve)));
    invalidate("banners");
    finish("old");
    await slow;
    expect(await cached("banners", async () => "new")).toBe("new");
  });

  it("does not keep a failed load", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue("ok");
    await expect(cached("banners", load)).rejects.toThrow("db down");
    expect(await cached("banners", load)).toBe("ok");
  });
});
