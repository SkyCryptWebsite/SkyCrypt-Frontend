import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import AdditionalStats from "./AdditionalStats.svelte";

vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getProfileContext: () => ({ current: { uuid: "uuid", profile_id: "profile" } })
}));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({
  // SvelteKit hands remote errors to a boundary in this shape.
  getProfileNetworth: () => Promise.reject({ status: 503, message: "Networth is unavailable" })
}));

it("explains why the networth failed to load", async () => {
  const { getByRole, getByText } = await render(AdditionalStats);
  await getByRole("button", { name: "Networth:" }).click();
  await expect.element(getByText("Networth is unavailable")).toBeVisible();
});
