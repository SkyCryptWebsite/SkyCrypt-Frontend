export type SectionName =
  | "Gear"
  | "Accessories"
  | "Pets"
  | "Inventory"
  | "Skills"
  | "Dungeons"
  | "Slayer"
  | "Minions"
  | "Bestiary"
  | "Collections"
  | "Crimson_Isle"
  | "Rift"
  | "Misc"
  | "Leaderboards";

export type SectionID = { id: number; name: SectionName };
