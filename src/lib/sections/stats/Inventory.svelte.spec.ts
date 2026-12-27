import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { Inventory as InventoryData, StrippedItem } from "#lib/shared/api/orval-generated";
import WithContext from "../../../test-utils/WithContext.svelte";
import Inventory from "./Inventory.svelte";

const inventories = vi.hoisted((): InventoryData[] => []);
vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getMobileContext: () => ({ current: false }),
  getPreferences: () => ({ mctooltip: false }),
  getPacksContext: () => ({ current: [] }),
  getEnchantmentsContext: () => ({ current: [] }),
  getProfileContext: () => ({ current: { uuid: "uuid", profile_id: "profile" } })
}));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({ getProfileInventory: async () => inventories }));

const item = (display_name: string, more?: StrippedItem): StrippedItem => ({
  display_name,
  texture_path: `/api/item/${display_name}`,
  ...more
});
const backpack = (name: string) => item(name, { lore: [`Lore of ${name}`], containsItems: [item(`${name} item`)] });

it("only renders what the open backpack holds, and leaves empty slots out of the tabs", async () => {
  inventories.push(
    { name: "Backpack", items: [backpack("First"), { texture_path: "" }, backpack("Second")] },
    { name: "Museum", items: [backpack("Third")] }
  );
  const screen = await render(WithContext, { component: Inventory, withTooltipProvider: true });
  const { container, getByRole } = screen;
  await expect.element(getByRole("tab", { name: "Backpack" })).toBeVisible();
  // Two inventories and two backpacks.
  expect(container.querySelectorAll('[role="tab"]')).toHaveLength(4);
  expect(container.textContent).not.toContain("Lore of");

  await getByRole("tab").nth(3).click();
  await expect.poll(() => container.textContent).toContain("Lore of Second");
  expect(container.textContent).not.toContain("Lore of First");

  await getByRole("tab", { name: "Museum" }).click();
  await expect.poll(() => container.textContent).not.toContain("Lore of");
});
