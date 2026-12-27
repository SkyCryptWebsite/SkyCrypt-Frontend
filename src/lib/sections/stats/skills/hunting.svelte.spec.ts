import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { AttributeShard } from "#lib/shared/api/orval-generated";
import WithContext from "../../../../test-utils/WithContext.svelte";
import Hunting from "./hunting.svelte";

const shard = (name: string, progress: AttributeShard): AttributeShard => ({
  name,
  rarity: "common",
  maxSyphon: 10,
  // The backend sends 0 for shards that were never captured.
  capturedTimestamp: 0,
  ...progress
});

const shards = vi.hoisted((): AttributeShard[] => []);
vi.mock("$app/env/public", () => ({ PUBLIC_DISCORD_INVITE: "" }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getMobileContext: () => ({ current: false }),
  getCombinedContext: () => ({ current: { skills: { hunting: { shards } } } })
}));

it("lists owned shards before shards the player never had", async () => {
  shards.push(shard("Untouched", {}), shard("Zealous", { owned: 2 }), shard("Yellow", { capturedTimestamp: 1 }));
  const { container } = await render(WithContext, { component: Hunting, withTooltipProvider: true });
  const text = container.textContent;
  expect(text.indexOf("Yellow")).toBeLessThan(text.indexOf("Zealous"));
  expect(text.indexOf("Zealous")).toBeLessThan(text.indexOf("Untouched"));
});
