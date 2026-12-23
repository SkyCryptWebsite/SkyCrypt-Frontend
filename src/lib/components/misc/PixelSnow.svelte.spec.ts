import { afterEach, describe, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import PixelSnow from "./PixelSnow.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function framesRequested() {
  const spy = vi.spyOn(window, "requestAnimationFrame");
  await wait(100);
  const { length } = spy.mock.calls;
  spy.mockRestore();
  return length;
}

describe("PixelSnow", () => {
  afterEach(() => vi.restoreAllMocks());

  it("only runs its frame loop while something moves", async ({ expect }) => {
    const { rerender, unmount } = await render(PixelSnow, { style: "width: 100px; height: 100px" });
    await expect.poll(framesRequested, { timeout: 5000 }).toBeGreaterThan(1);

    await rerender({ paused: true });
    await expect.poll(framesRequested, { timeout: 5000 }).toBe(0);

    await rerender({ paused: true, color: "#ff0000" });
    await expect.poll(framesRequested, { timeout: 5000 }).toBe(0);

    await rerender({ paused: false });
    await expect.poll(framesRequested, { timeout: 5000 }).toBeGreaterThan(1);

    await unmount();
    await expect.poll(framesRequested, { timeout: 5000 }).toBe(0);
  });
});
