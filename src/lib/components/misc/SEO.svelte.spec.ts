import { describe, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import SEO from "./SEO.svelte";

vi.mock("$app/state", () => ({
  page: {
    url: new URL("https://sky.shiiyu.moe/stats/bec5e6f707b1457a996dfabee70f0fe3/10c7aa0e-9a02-48c8-a216-52f84dcbd5db"),
    params: { ign: "bec5e6f707b1457a996dfabee70f0fe3", profile: "10c7aa0e-9a02-48c8-a216-52f84dcbd5db" }
  }
}));

vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "https://discord.gg/test" }));

describe("SEO", () => {
  it("canonicalizes UUID stats URLs to the username and profile name", async ({ expect }) => {
    await render(SEO, {
      embedData: { username: "tiltedhoney", uuid: "bec5e6f707b1457a996dfabee70f0fe3", profile_cute_name: "Kiwi" }
    });

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    expect(canonical?.href).toBe("https://sky.shiiyu.moe/stats/tiltedhoney/Kiwi");

    const jsonLd = JSON.parse(document.head.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}");
    expect(jsonLd.mainEntity.identifier).toBe("bec5e6f707b1457a996dfabee70f0fe3");
    // /stats has no page, so the breadcrumb goes straight from Home to the profile.
    expect(jsonLd.breadcrumb.itemListElement.map((item: { item: string }) => item.item)).toEqual([
      "https://sky.shiiyu.moe/",
      "https://sky.shiiyu.moe/stats/tiltedhoney/Kiwi"
    ]);
    // Discord reads the component embed from the server-rendered head.
    expect(document.head.querySelector("#discord\\:component-embed")?.textContent).toContain("tiltedhoney");
  });
});
