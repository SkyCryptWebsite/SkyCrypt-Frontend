import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import CardBuilderContent from "./CardBuilderContent.svelte";

// Together these make a preview URL that loads without a server.
vi.mock("$app/state", () => ({ page: { url: { origin: "data:image/gif;base64," }, params: {} } }));
vi.mock("$app/paths", () => ({
  resolve: () => "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
}));

vi.mock("$app/env/public", () => ({}));

it("stops the preview spinner after a reset that leaves the card unchanged", async () => {
  const { container, getByRole } = await render(CardBuilderContent);
  const spinner = () => container.querySelector(".animate-spin");
  // The URL debounce keeps the spinner up for the first two seconds.
  await expect.poll(spinner, { timeout: 5000 }).toBeNull();

  await getByRole("button", { name: "Reset to Defaults" }).click();
  await expect.poll(spinner).toBeNull();
});
