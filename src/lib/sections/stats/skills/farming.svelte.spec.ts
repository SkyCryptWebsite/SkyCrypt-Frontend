import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { FarmingOutput } from "#lib/shared/api/orval-generated";
import WithContext from "../../../../test-utils/WithContext.svelte";
import Farming from "./farming.svelte";

const farming = vi.hoisted((): FarmingOutput => ({}));
vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getMobileContext: () => ({ current: false }),
  getProfileContext: () => ({ current: {} }),
  getCombinedContext: () => ({ current: { skills: { farming } } })
}));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({}));

const show = async (data: FarmingOutput) => {
  Object.assign(farming, data);
  return (await render(WithContext, { component: Farming, withTooltipProvider: true })).container;
};

it("lists medals from bronze to diamond", async () => {
  const medal = { amount: 0, total: 1 };
  const { textContent } = await show({
    medals: { bronze: medal, diamond: medal, gold: medal, platinum: medal, silver: medal }
  });
  expect(textContent.match(/bronze|silver|gold|platinum|diamond/g)).toEqual([
    "bronze",
    "silver",
    "gold",
    "platinum",
    "diamond"
  ]);
});

it("only marks unique golds as maxed with one for every crop", async () => {
  const isMaxed = async (uniqueGolds: number) => (await show({ uniqueGolds })).querySelector(".text-accent-2") !== null;
  expect(await isMaxed(10)).toBe(false);
  expect(await isMaxed(13)).toBe(true);
});
