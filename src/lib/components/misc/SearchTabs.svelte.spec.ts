import { createRawSnippet } from "svelte";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import SearchTabs from "./SearchTabs.svelte";

vi.mock("$ctx", () => ({ getMobileContext: () => ({ current: false }) }));

it("renders the items of the open tab only", async () => {
  const { container, getByRole } = await render(SearchTabs, {
    tabs: [
      { value: "hub", label: "Hub", items: ["Zombie", "Spider"] },
      { value: "end", label: "End", items: ["Enderman"] }
    ],
    item: createRawSnippet((name: () => unknown) => ({ render: () => `<p>${name()}</p>` })),
    itemKey: (name) => String(name),
    searchKeys: (name) => [String(name)]
  });
  const items = () => [...container.querySelectorAll("p")].map((item) => item.textContent);

  await expect.poll(items).toEqual(["Zombie", "Spider"]);
  await getByRole("tab", { name: "End" }).click();
  await expect.poll(items).toEqual(["Enderman"]);
});
