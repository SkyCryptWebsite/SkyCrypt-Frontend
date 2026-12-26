export const gameModeIcons = {
  ironman: "♲",
  bingo: "Ⓑ",
  island: "☀"
} as const;

/** The backend calls stranded "island" on profiles and "stranded" on leaderboards. */
export const GAME_MODE_EMOJI: Partial<Record<string, string>> = {
  ironman: "♻️",
  island: "🌴",
  stranded: "🌴",
  bingo: "🎲"
};
