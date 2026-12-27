import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import PlayerProfile from "./PlayerProfile.svelte";

vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getFavorites: () => ({ current: [] }),
  getPreferences: () => ({ festive: false }),
  getHoverContext: () => ({ current: false }),
  getProfileContext: () => ({ current: { username: "tiltedhoney", apiSettings: { inventory: false } } })
}));
vi.mock("#lib/shared/profile-emoji.remote", () => ({ getProfileEmoji: async () => null }));

it("keeps the API notice open after a tap", async () => {
  const { getByRole } = await render(PlayerProfile);
  const warning = getByRole("button", { name: "Some API settings are off" });
  const element = await warning.element();
  // A tap fires pointerenter before its click.
  element.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  await warning.click();
  await expect.element(warning).toHaveAttribute("aria-expanded", "true");
});
