import { itemTooltipTether } from "$ctx";
import { afterEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import ItemTooltip from "../../../test-utils/ItemTooltip.svelte";
import WithContext from "../../../test-utils/WithContext.svelte";

vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getPacksContext: () => ({ current: [] }),
  getPreferences: () => ({ mctooltip: false })
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

it("closes when its item disappears and its image finishes while the page still loads", async () => {
  const images: { onerror?: () => void }[] = [];
  vi.stubGlobal(
    "Image",
    class {
      constructor() {
        images.push(this);
      }
    }
  );
  vi.spyOn(window, "fetch").mockResolvedValue(Response.json({ texture: "", texture_pack: "" }));

  const props = (showItem: boolean, data: Promise<string>) => ({
    component: ItemTooltip,
    componentProps: { showItem, data },
    withTooltipProvider: true
  });
  const { container, getByText, rerender } = await render(WithContext, props(true, Promise.resolve("first")));
  itemTooltipTether.open(container.querySelector("[data-tooltip-trigger]")!.id);
  await expect.element(getByText("AXE")).toBeVisible();

  const { promise, resolve } = Promise.withResolvers<string>();
  const rerendered = rerender(props(false, promise));
  images.forEach((image) => image.onerror?.());
  resolve("second");
  await rerendered;
  await expect.element(getByText("second")).toBeVisible();
  await expect.element(getByText("AXE")).not.toBeInTheDocument();
});
