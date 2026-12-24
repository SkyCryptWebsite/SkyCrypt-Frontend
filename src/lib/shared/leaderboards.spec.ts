import { describe, expect, it } from "vitest";
import {
  bestRankHref,
  entryAnchor,
  formatLeaderboardValue,
  pageForPosition,
  parseMode,
  parsePage,
  playerHref,
  playerName,
  shortAmount
} from "./leaderboards";

describe("parseMode", () => {
  it("falls back to all for missing or unknown modes", () => {
    expect(parseMode(null)).toBe("all");
    expect(parseMode("hardcore")).toBe("all");
    expect(parseMode("ironman")).toBe("ironman");
  });
});

describe("parsePage", () => {
  it("clamps to the pages the backend accepts", () => {
    expect(parsePage(null)).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("7")).toBe(7);
    expect(parsePage("99999")).toBe(1000);
  });
});

describe("pageForPosition", () => {
  it("finds the page a position lands on", () => {
    expect(pageForPosition(1)).toBe(1);
    expect(pageForPosition(50)).toBe(1);
    expect(pageForPosition(51)).toBe(2);
    expect(pageForPosition(1000)).toBe(20);
  });
});

describe("entryAnchor", () => {
  it("leaves the player out on profile boards", () => {
    expect(entryAnchor("p1", "u1")).toBe("entry-p1-u1");
    expect(entryAnchor("p1", "u1", true)).toBe("entry-p1");
    expect(entryAnchor("p1")).toBe("entry-p1");
  });
});

describe("players whose name Mojang didn't return", () => {
  const uuid = "20934ef9488c465180a78f861586b4cf";

  it("links to the UUID instead of failing the page", () => {
    expect(playerHref({ username: "", uuid }, "Apple")).toBe(`/stats/${uuid}/Apple`);
    expect(playerHref({ username: "Refraction", uuid }, "")).toBe("/stats/Refraction");
    expect(playerHref(undefined, "Apple")).toBeUndefined();
  });

  it("still shows a name", () => {
    expect(playerName({ username: "", uuid })).toBe("Unknown player");
    expect(playerName({ username: "Refraction", uuid })).toBe("Refraction");
  });
});

describe("bestRankHref", () => {
  it("links to the highest of the player's profiles on that board", () => {
    const networth = { id: "networth" };
    const ranks = {
      uuid: "u1",
      profiles: [
        { profile_id: "p1", ranks: [{ leaderboard: networth, position: 210 }] },
        {
          profile_id: "p2",
          ranks: [
            { leaderboard: { id: "skill:farming" }, position: 1 },
            { leaderboard: networth, position: 51 }
          ]
        },
        { profile_id: "p3", ranks: null }
      ]
    };
    expect(bestRankHref(ranks, "networth")).toBe("/leaderboards/networth?page=2#entry-p2-u1");
    expect(bestRankHref(ranks, "slayer:total")).toBeUndefined();
    expect(bestRankHref({ uuid: "u1", profiles: null }, "networth")).toBeUndefined();
  });
});

describe("formatLeaderboardValue", () => {
  it("shows levels with their XP and times as run times", () => {
    expect(formatLeaderboardValue({ id: "skyblock_level", unit: "level" }, 620.45, 62045)).toEqual({
      value: "620.45",
      detail: "62,045 XP"
    });
    expect(formatLeaderboardValue({ id: "skill:farming", unit: "level" }, 60, 111672425)).toEqual({
      value: "111,672,425 XP",
      detail: "Level 60"
    });
    expect(formatLeaderboardValue({ unit: "time" }, 323_000).value).toMatch(/05:23$/);
    expect(formatLeaderboardValue({ unit: "amount" }, 1234567)).toEqual({ value: "1,234,567" });
  });

  it("shortens long amounts on request", () => {
    const farming = { id: "skill:farming", unit: "level" } as const;
    expect(formatLeaderboardValue(farming, 60, 1_323_223_966, shortAmount).value).toBe("1.32B XP");
    expect(formatLeaderboardValue(farming, 60, 999_999, shortAmount).value).toBe("999,999 XP");
    expect(formatLeaderboardValue({ unit: "amount" }, 1234567, 0, shortAmount).value).toBe("1.23M");
  });
});
