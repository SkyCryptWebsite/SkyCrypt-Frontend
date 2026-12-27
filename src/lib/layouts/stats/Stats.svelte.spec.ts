import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Stats from "./Stats.svelte";

vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getProfileContext: () => ({ current: { uuid: "uuid", profile_id: "profile" } })
}));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  getPlayerStats: () => ({ loading: false, current: { stats: [] } })
}));

it("keeps keyboard focus on the button that shows and hides the stats", async () => {
  const { getByRole } = await render(Stats);
  await getByRole("button", { name: "Show Stats" }).click();

  const hide = getByRole("button", { name: "Hide Stats" });
  await expect.element(hide).toHaveFocus();
  await expect.element(hide).toHaveAttribute("aria-expanded", "true");
});
