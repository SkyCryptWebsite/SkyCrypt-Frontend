import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import NitroAds from "./NitroAds.svelte";

vi.mock("#lib/shared/ads", () => ({ AD_REPORT: {}, detectNitroBlock: async () => false }));

it("keeps toasts off the video ad while the anchor is still loading", async () => {
  window.nitroAds = {
    createAd(id) {
      if (id !== "skycrypt-video") return new Promise(() => {});
      const video = document.createElement("div");
      video.id = id;
      video.style.cssText = "position: fixed; bottom: 0; left: 0; width: 178px; height: 100px";
      document.body.append(video);
      return Promise.resolve({} as never);
    }
  };
  await render(NitroAds);

  await expect.poll(() => document.documentElement.style.getPropertyValue("--video-height")).toBe("100px");
});
