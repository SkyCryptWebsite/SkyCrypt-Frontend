import { resolve } from "$app/paths";
import type {
  GetLeaderboardMode,
  LeaderboardInfo,
  LeaderboardPlayer,
  LeaderboardPlayerRanks,
  LeaderboardRank
} from "#lib/shared/api/orval-generated";
import { formatNumber, formatRunTime } from "#lib/shared/helper";

export type LeaderboardMode = GetLeaderboardMode;

export const LEADERBOARD_PAGE_SIZE = 50;
const PAGE_MAX = 1000;

export const MODE_LABELS: Record<LeaderboardMode, string> = {
  all: "All modes",
  normal: "Normal",
  ironman: "Ironman",
  stranded: "Stranded",
  bingo: "Bingo"
};

export const LEADERBOARD_MODES = Object.keys(MODE_LABELS) as LeaderboardMode[];

export const MODE_EMOJI: Partial<Record<string, string>> = {
  ironman: "♻️",
  stranded: "🌴",
  bingo: "🎲"
};

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const level = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function parseMode(value: string | null): LeaderboardMode {
  return LEADERBOARD_MODES.find((mode) => mode === value) ?? "all";
}

export function parsePage(value: string | null): number {
  const page = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(page, PAGE_MAX);
}

/** The value as shown, plus the raw amount behind it when that says something the value doesn't. */
export function formatLeaderboardValue(
  board: LeaderboardInfo = {},
  value = 0,
  raw = 0,
  amount: (n: number) => string = integer.format
): { value: string; detail?: string } {
  switch (board.unit) {
    case "level":
      // Capped levels tie at the top, so their XP is what ranks them.
      if (board.id !== "skyblock_level") {
        return { value: `${amount(raw)} XP`, detail: `Level ${level.format(value)}` };
      }
      return { value: level.format(value), detail: `${integer.format(raw)} XP` };
    case "xp":
      return { value: `${amount(value)} XP` };
    case "coins":
      return { value: formatNumber(value), detail: `${integer.format(value)} coins` };
    case "time":
      return { value: formatRunTime(value) };
    default:
      return { value: amount(value) };
  }
}

/** Shortens millions and up, for narrow screens where the full amount leaves no room for the name. */
export function shortAmount(n: number) {
  return n < 1_000_000 ? integer.format(n) : formatNumber(n);
}

/** Element id of a board row; profile boards rank whole profiles, so the player isn't part of it. */
export function entryAnchor(profileId = "", uuid = "", profileBoard = false) {
  return profileBoard || !uuid ? `entry-${profileId}` : `entry-${profileId}-${uuid}`;
}

/** The backend leaves a username empty when Mojang doesn't return it in time. */
export function playerName(player?: LeaderboardPlayer) {
  return player?.username || "Unknown player";
}

export function playerHref(player?: LeaderboardPlayer, profile?: string) {
  const ign = player?.username || player?.uuid;
  if (!ign) return undefined;
  return resolve("/stats/[ign=ign]/[[profile=profile]]", { ign, profile: profile || undefined });
}

/** The page of the all modes board that holds a 1-based position. */
export function pageForPosition(position = 1, limit = LEADERBOARD_PAGE_SIZE) {
  return Math.min(Math.max(1, Math.ceil(position / limit)), PAGE_MAX);
}

/** Links to a rank's row on the all modes board. */
export function rankHref({ leaderboard, position }: LeaderboardRank, profileId?: string, uuid?: string) {
  const pageNumber = pageForPosition(position);
  const board = resolve("/leaderboards/[leaderboard]", { leaderboard: leaderboard?.id ?? "" });
  return `${board}${pageNumber > 1 ? `?page=${pageNumber}` : ""}#${entryAnchor(profileId, uuid, leaderboard?.profile)}`;
}

/** Links to the row of a player's highest profile on a board, if any of them is on it. */
export function bestRankHref({ uuid, profiles }: LeaderboardPlayerRanks, leaderboard: string) {
  const best = (profiles ?? [])
    .flatMap(({ profile_id, ranks }) => (ranks ?? []).map((rank) => ({ rank, profile_id })))
    .filter(({ rank }) => rank.leaderboard?.id === leaderboard)
    .toSorted((a, b) => (a.rank.position ?? Infinity) - (b.rank.position ?? Infinity))[0];
  return best && rankHref(best.rank, best.profile_id, uuid);
}

/** Splits boards by their group, keeping the backend's order. Boards without a group share the "" key. */
export function groupBoards(boards: LeaderboardInfo[]) {
  const groups = new Map<string, LeaderboardInfo[]>();
  for (const board of boards) {
    const key = board.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), board]);
  }
  return [...groups];
}
