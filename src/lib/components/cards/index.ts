import type { StatsOutput } from "$src/lib/shared/api/orval-generated";
import { createContext } from "svelte";
import type { OptionGroup } from "./default/schema";
import { cardConfigSchema } from "./default/schema";
import { leaderboardsCardSchema } from "./leaderboards/schema";

export type CardData = {
  profile?: StatsOutput;
};

export type CardPreset = {
  id: string;
  name: string;
  description: string;
  schema: readonly OptionGroup[];
};

export { default as DefaultCard } from "./default/Base.svelte";
export { default as LeaderboardsCard } from "./leaderboards/Base.svelte";

export const defaultPreset: CardPreset = {
  id: "default",
  name: "Default",
  description: "The classic SkyCrypt profile card",
  schema: cardConfigSchema
};

export const leaderboardsPreset: CardPreset = {
  id: "leaderboards",
  name: "Leaderboards",
  description: "The profile's best leaderboard ranks",
  schema: leaderboardsCardSchema
};

export const cardPresets: CardPreset[] = [defaultPreset, leaderboardsPreset];

export const [getCardDataContext, setCardDataContext] = createContext<CardData>();
