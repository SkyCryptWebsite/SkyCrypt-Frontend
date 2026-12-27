import type { sections } from "#lib/sections/constants";

export type SectionName = (typeof sections)[number]["name"];

export type SectionID = { id: number; name: SectionName };
