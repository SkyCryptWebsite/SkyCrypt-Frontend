import type { Snippet } from "svelte";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { PlayerStat } from "#lib/shared/api/orval-generated";
import WithContext from "../../../test-utils/WithContext.svelte";
import * as Empty from "../ui/empty";
import Stat from "./Stat.svelte";

const internalState = vi.hoisted(() => ({ content: undefined as unknown }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getInternalState: () => internalState
}));

/** The text of the breakdown, which the page shows in a tooltip or drawer. */
async function open(data: PlayerStat) {
  const screen = await render(WithContext, {
    component: Stat,
    componentProps: { data },
    withTooltipProvider: true
  });
  await screen.getByText("health").click();
  const breakdown = await render(Empty.Root, { children: internalState.content as Snippet });
  return breakdown.container.textContent;
}

it("shows only what was added to the base value as the bonus", async () => {
  const breakdown = await open({ name: "health", statsInfo: { base: 100, armor: 900, total: 1000 } });
  expect(breakdown).toContain("Bonus health: 900");
});

it("leaves the bonus out when a stat only has its base value", async () => {
  const breakdown = await open({ name: "health", statsInfo: { base: 100, total: 100 } });
  expect(breakdown).not.toContain("Bonus");
});

it("shows a percent sign for percent stats", async () => {
  const { container } = await render(WithContext, {
    component: Stat,
    componentProps: { data: { name: "crit_chance", percent: true, statsInfo: { total: 80 } } },
    withTooltipProvider: true
  });
  expect(container.textContent).toContain("80%");
});
