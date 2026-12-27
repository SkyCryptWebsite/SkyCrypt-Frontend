import type { ThemeV5 } from "./schema";

export const DEFAULT_THEME: ThemeV5 = {
  schema: 5,
  modes: {
    dark: {
      cssVars: {}
    },
    light: {
      cssVars: {}
    }
  },
  metadata: {
    id: "default",
    name: "Default Theme",
    author: "SkyCrypt Team",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1
  }
};

export const FIRST_PARTY_THEMES = [DEFAULT_THEME];

export const newThemeId = () => `custom-${Math.random().toString(36).slice(2)}`;
