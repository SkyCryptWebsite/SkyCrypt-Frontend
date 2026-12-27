import { isHttpError } from "@sveltejs/kit";
import { describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

function post(address: string, message = "x") {
  const discard = vi.fn();
  const event = {
    request: new Request("https://sky.shiiyu.moe/api/client-logs", {
      method: "POST",
      headers: { origin: "https://sky.shiiyu.moe" },
      body: JSON.stringify({ level: "warn", message })
    }),
    url: new URL("https://sky.shiiyu.moe/api/client-logs"),
    locals: { log: { discard, set: vi.fn(), setLevel: vi.fn() } },
    getClientAddress: () => address
  } as unknown as Parameters<typeof POST>[0];
  return { discard, result: Promise.resolve().then(() => POST(event)) };
}

describe("POST /api/client-logs", () => {
  it("drops the wide event of rate-limited requests", async () => {
    for (let i = 0; i < 30; i++) {
      const { discard, result } = post("203.0.113.7");
      expect((await result).status).toBe(204);
      expect(discard).not.toHaveBeenCalled();
    }
    const { discard, result } = post("203.0.113.7");
    const thrown = await result.catch((e: unknown) => e);
    expect(isHttpError(thrown, 429)).toBe(true);
    expect(discard).toHaveBeenCalledOnce();
  });

  it("writes no log row for a report it drops", async () => {
    const { discard, result } = post("203.0.113.8", "ResizeObserver loop limit exceeded");
    expect((await result).status).toBe(204);
    expect(discard).toHaveBeenCalledOnce();
  });
});
