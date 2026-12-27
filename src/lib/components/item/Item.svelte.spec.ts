import { beforeEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { StrippedItem } from "#lib/shared/api/orval-generated";
import WithContext from "../../../test-utils/WithContext.svelte";
import ItemContent from "./item-content.svelte";
import Item from "./Item.svelte";

vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getPacksContext: () => ({ current: [{ id: "HYPIXEL_PLUS", name: "Hypixel Plus" }] }),
  getPreferences: () => ({ mctooltip: false })
}));

const piece = (id: string): StrippedItem => ({ display_name: id, texture_path: `/api/item/${id}` });
const fetch = vi.spyOn(window, "fetch");

beforeEach(() => {
  fetch.mockReset();
});

it("doesn't look up an item's pack before its tooltip opens", async () => {
  const { getByAltText } = await render(WithContext, {
    component: Item,
    componentProps: { piece: piece("AXE") },
    withTooltipProvider: true
  });
  await expect.element(getByAltText("AXE")).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

it("drops the last item's pack credit while the next pack is looked up", async () => {
  fetch
    .mockResolvedValueOnce(Response.json({ texture: "", texture_pack: "HYPIXEL_PLUS" }))
    .mockReturnValueOnce(new Promise(() => {}));
  const { getByText, rerender } = await render(ItemContent, { piece: piece("SWORD") });
  await expect.element(getByText("Hypixel Plus")).toBeVisible();

  await rerender({ piece: piece("BOW") });
  await expect.element(getByText("BOW")).toBeVisible();
  expect(getByText("Hypixel Plus").query()).toBeNull();
});
