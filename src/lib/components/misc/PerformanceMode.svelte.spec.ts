import { flushSync, tick } from "svelte";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import PerformanceMode from "./PerformanceMode.svelte";

const { warning } = vi.hoisted(() => ({ warning: vi.fn() }));
vi.mock("svelte-sonner", () => ({ toast: { warning, message: vi.fn() } }));
vi.mock("$ctx", () => ({ getPreferences: () => ({ performanceMode: false }) }));

let now = 0;
let id = 0;
const frames = new Map<number, FrameRequestCallback>();
const { navigated } = vi.hoisted(() => ({ navigated: vi.fn<(callback: () => void) => void>() }));
vi.mock("$app/navigation", () => ({ afterNavigate: navigated }));

function play(seconds: number, fps: number) {
  for (let frame = 0; frame < seconds * fps; frame++) {
    now += 1000 / fps;
    for (const [frame, callback] of [...frames]) {
      frames.delete(frame);
      callback(now);
    }
  }
}

describe("PerformanceMode", () => {
  beforeEach(() => {
    now = 0;
    frames.clear();
    warning.mockClear();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.set(++id, callback);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((frame) => void frames.delete(frame));
  });
  afterEach(() => vi.restoreAllMocks());

  it("suggests Performance Mode once, after 15 slow seconds in a row", async ({ expect }) => {
    await render(PerformanceMode);

    play(14, 10);
    play(1, 50);
    play(14, 10);
    expect(warning).not.toHaveBeenCalled();

    play(1, 10);
    expect(warning).toHaveBeenCalledOnce();
    await tick();
    play(60, 10);
    expect(warning).toHaveBeenCalledOnce();
  });

  it("accepts a 23.976 Hz screen", async ({ expect }) => {
    await render(PerformanceMode);

    play(60, 23.976);
    expect(warning).not.toHaveBeenCalled();
  });

  it("stops measuring a fast page, until the next page opens", async ({ expect }) => {
    await render(PerformanceMode);

    play(31, 60);
    flushSync();
    expect(frames.size).toBe(0);

    navigated.mock.lastCall![0]();
    flushSync();
    play(15, 10);
    expect(warning).toHaveBeenCalledOnce();
  });

  it("starts counting again after a tab switch", async ({ expect }) => {
    await render(PerformanceMode);

    play(14, 10);
    document.dispatchEvent(new Event("visibilitychange"));
    play(14, 10);
    expect(warning).not.toHaveBeenCalled();
  });
});
