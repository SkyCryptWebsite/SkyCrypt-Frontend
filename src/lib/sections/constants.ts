import type { SectionName } from "#lib/sections/types";

export const sections = [
  { id: 0, name: "Gear" },
  { id: 1, name: "Accessories" },
  { id: 2, name: "Pets" },
  { id: 3, name: "Inventory" },
  { id: 4, name: "Skills" },
  { id: 5, name: "Dungeons" },
  { id: 6, name: "Slayer" },
  { id: 7, name: "Minions" },
  { id: 8, name: "Bestiary" },
  { id: 9, name: "Collections" },
  { id: 10, name: "Crimson_Isle" },
  { id: 11, name: "Rift" },
  { id: 12, name: "Misc" },
  { id: 13, name: "Leaderboards" }
] as const satisfies readonly { id: number; name: string }[];

/** Inventory and Leaderboards load their own data. */
export function isDataSection(name: SectionName) {
  return name !== "Inventory" && name !== "Leaderboards";
}
