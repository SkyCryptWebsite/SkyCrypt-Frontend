export enum APIEndpointName {
  COMBINED = "Combined",
  NETWORTH = "Networth",
  INVENTORY = "Inventory",
  STATS = "Player Stats",
  PROFILE = "Profile Stats",
  GARDEN = "Garden",
  EMBED = "Embed Data",
  RESOURCEPACK = "Resource Pack",
  ENCHANTMENTS = "Enchantments",
  SEARCH = "Search",
  USERNAME = "Username",
  LEADERBOARDS = "Leaderboards"
}

export type ItemStats = Record<string, number>;

// Typed from one icon: importing the "@lucide/svelte" root adds ~4,700 files to every type-aware lint and type check.
export type LucideIcon = typeof import("@lucide/svelte/icons/link").default;

export * from "./newsroom";
