import { afterEach, describe, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Navbar from "./Navbar.svelte";

const { internalState } = vi.hoisted(() => ({ internalState: { tabValue: "Gear", navbarPinned: false } }));
vi.mock("$ctx", () => ({
  getInternalState: () => internalState,
  getPreferences: () => ({ sectionOrder: [{ id: 0, name: "Gear" }] }),
  getProfileContext: () => ({ current: {} })
}));
vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("$app/state", () => ({ page: { url: new URL("https://sky.shiiyu.moe/stats/tiltedhoney"), state: {} } }));

describe("Navbar", () => {
  afterEach(() => vi.unstubAllGlobals());

  // The header is on every page and stays double height while this is set.
  it("unpins when the visitor leaves the profile", async ({ expect }) => {
    let notify: IntersectionObserverCallback = () => {};
    class Observer {
      constructor(callback: IntersectionObserverCallback) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", Observer);

    const { unmount } = await render(Navbar);
    const entry = { boundingClientRect: { top: 0 }, intersectionRatio: 0.9 } as IntersectionObserverEntry;
    notify([entry], {} as IntersectionObserver);
    expect(internalState.navbarPinned).toBe(true);

    await unmount();
    expect(internalState.navbarPinned).toBe(false);
  });
});
