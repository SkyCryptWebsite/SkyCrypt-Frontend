import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import ContentAd from "./ContentAd.svelte";

const internalState = vi.hoisted(() => ({ toastsOnTop: false }));
vi.mock("$ctx", () => ({ getInternalState: () => internalState }));
vi.mock("#lib/shared/ads.remote", () => ({ getAdFree: async () => false }));

const holder = () => document.getElementById("test-ad")!;
const scrollAdTo = (top: number) =>
  scrollTo({ top: holder().getBoundingClientRect().top + scrollY - top, behavior: "instant" });
const fill = (bidder: string) =>
  document.dispatchEvent(new CustomEvent("nitroAds.rendered", { detail: { id: "test-ad", adInfo: { bidder } } }));

async function renderAd() {
  const screen = await render(ContentAd, { id: "test-ad" });
  await expect.poll(holder).not.toBeNull();
  return screen;
}

beforeEach(() => {
  internalState.toastsOnTop = false;
  window.nitroAds = { createAd: () => null };
  document.body.style.padding = "200vh 0";
});
afterEach(() => document.body.removeAttribute("style"));

it("moves toasts to the top only while the ad is where they normally sit", async () => {
  const { unmount } = await renderAd();
  fill("test");
  expect(internalState.toastsOnTop).toBe(false);

  scrollAdTo(innerHeight - 100);
  await expect.poll(() => internalState.toastsOnTop).toBe(true);

  scrollAdTo(60);
  await expect.poll(() => internalState.toastsOnTop).toBe(false);

  scrollAdTo(innerHeight - 100);
  await expect.poll(() => internalState.toastsOnTop).toBe(true);
  await unmount();
  expect(internalState.toastsOnTop).toBe(false);
});

it("leaves toasts alone when no ad fills the slot", async () => {
  await renderAd();
  fill("blank");
  scrollAdTo(innerHeight - 100);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  expect(internalState.toastsOnTop).toBe(false);
});
