import { afterEach, describe, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import PixelSnow from "./PixelSnow.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Frames requested in 200ms, after giving the loop time to start or stop. */
async function framesRequested() {
  await wait(200);
  const spy = vi.spyOn(window, "requestAnimationFrame");
  await wait(200);
  const { length } = spy.mock.calls;
  spy.mockRestore();
  return length;
}

describe("PixelSnow", () => {
  afterEach(() => vi.restoreAllMocks());

  it("only runs its frame loop while something moves", async ({ expect }) => {
    const { rerender, unmount } = await render(PixelSnow, { style: "width: 100px; height: 100px" });
    expect(await framesRequested()).toBeGreaterThan(1);

    await rerender({ paused: true });
    expect(await framesRequested()).toBe(0);

    await rerender({ paused: true, color: "#ff0000" });
    expect(await framesRequested()).toBe(0);

    await rerender({ paused: false });
    expect(await framesRequested()).toBeGreaterThan(1);

    await unmount();
    expect(await framesRequested()).toBe(0);
  });
});
