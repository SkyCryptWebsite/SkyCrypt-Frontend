import { expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { cdp } from "vitest/browser";
import Sections from "./Sections.svelte";

vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getInternalState: () => ({ tabValue: "Slayer" }),
  getCombinedContext: () => ({ current: {} })
}));

const blockDownloads = (urls: string[]) => cdp().send("Network.setBlockedURLs", { urls });

it("downloads a section again on Retry after its first download failed", async () => {
  onTestFinished(async () => {
    await blockDownloads([]);
  });
  await cdp().send("Network.enable");
  await blockDownloads(["*/Slayer.svelte*"]);
  const { getByRole, getByText } = await render(Sections);
  await expect.element(getByText("Failed to load section Slayer")).toBeVisible();

  await blockDownloads([]);
  await getByRole("button", { name: "Retry" }).click();
  await expect.element(getByText("No Slayers")).toBeVisible();
});
