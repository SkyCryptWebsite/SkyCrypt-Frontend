import type { OptionGroup } from "./default/schema";
import { cardConfigSchema } from "./default/schema";
import { leaderboardsCardSchema } from "./leaderboards/schema";

export type CardPreset = {
  id: string;
  name: string;
  schema: readonly OptionGroup[];
};

export { default as DefaultCard } from "./default/Base.svelte";
export { default as LeaderboardsCard } from "./leaderboards/Base.svelte";

export const defaultPreset: CardPreset = {
  id: "default",
  name: "Default",
  schema: cardConfigSchema
};

const leaderboardsPreset: CardPreset = {
  id: "leaderboards",
  name: "Leaderboards",
  schema: leaderboardsCardSchema
};

export const cardPresets: CardPreset[] = [defaultPreset, leaderboardsPreset];
