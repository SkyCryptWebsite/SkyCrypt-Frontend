import { describe, it, vi } from "vitest";
import type { EmbedData } from "#lib/shared/api/orval-generated";
import { getGenericDescription, getGenericTitle, getLongDescription } from "#lib/shared/embedGenerator";

describe.concurrent("embedGenerator", () => {
  describe.concurrent("getLongDescription", () => {
    it("should return empty string when embedData is null", ({ expect }) => {
      expect.assertions(1);
      // @ts-expect-error Testing null case
      const result = getLongDescription(null);
      expect(result).toBe("");
    });

    it("should return empty string when username is missing", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        skyblock_level: 250.5
      };

      const result = getLongDescription(embedData);
      expect(result).toBe("");
    });

    it("lists every total, rounded and with its unit", ({ expect }) => {
      const result = getLongDescription({
        username: "TestPlayer",
        skyblock_level: 250.5,
        networth: { normal: 1500000000 },
        purse: 50000000,
        bank: 100000000,
        skills: { skillAverage: 45.5, skills: { farming: 50 } },
        dungeons: { classAverage: 40.5 },
        slayers: { xp: 5000000 }
      });
      for (const total of [
        "Level: 250.50",
        "Networth: 1.50B",
        "Purse: 50M",
        "Bank: 100M",
        "Skill Average: 45.5",
        "Class Average: 40.5",
        "Slayer XP: 5M"
      ]) {
        expect(result).toContain(total);
      }
    });

    it("should order skills correctly across groups", ({ expect }) => {
      expect.assertions(2);
      const embedData: EmbedData = {
        username: "TestPlayer",
        skills: {
          skillAverage: 50,
          skills: {
            enchanting: 60,
            combat: 50,
            farming: 40,
            hunting: 30,
            alchemy: 20
          }
        }
      };

      const result = getLongDescription(embedData);
      expect(result).toContain(
        "<:combat:1558225211923636315> 50 ︲ <:farming:1558225218567147651> 40 ︲ <:enchanting:1558225216164069436> 60"
      );
      expect(result).toContain("<:alchemy:1558225203379703858> 20 ︲ <:hunting:1558225223621283921> 30");
    });

    it("should not include skills when skills object is empty", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        skills: {
          skillAverage: 0,
          skills: {}
        }
      };

      const result = getLongDescription(embedData);
      expect(result).not.toContain("<:skills:1558225234547580948> **Skill Average:");
    });

    it("should default dungeoneering to 0 when undefined", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        dungeons: {
          classAverage: 20
        }
      };

      const result = getLongDescription(embedData);
      expect(result).toContain("<:dungeoneering:1558225213223866399> 0");
    });

    it("should not include dungeons when classAverage is undefined", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        dungeons: {
          dungeoneering: 30,
          classes: {
            mage: 40
          }
        }
      };

      const result = getLongDescription(embedData);
      expect(result).not.toContain("<:dungeons:1558225214444150794>");
    });

    it("should order dungeon classes correctly according to healer, mage, berserk, archer, tank", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        dungeons: {
          classAverage: 40,
          dungeoneering: 50,
          classes: {
            tank: 30,
            mage: 50,
            archer: 35,
            healer: 45,
            berserk: 40
          }
        }
      };

      const result = getLongDescription(embedData);
      expect(result).toContain(
        "<:dungeoneering:1558225213223866399> 50 ︲ <:healer:1558225222702866442> 45 ︲ <:mage:1558225227039637624> 50 ︲ <:berserk:1558225207322476544> 40 ︲ <:archer:1558225204704976966> 35 ︲ <:tank:1558225242030346390> 30"
      );
    });

    it("should order slayers correctly", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        slayers: {
          xp: 1000000,
          slayers: {
            blaze: 3,
            zombie: 9,
            wolf: 7,
            spider: 8
          }
        }
      };

      const result = getLongDescription(embedData);
      expect(result).toContain(
        "<:zombie:1558225246945939527> 9 ︲ <:spider:1558225239299727380> 8 ︲ <:wolf:1558225245532463225> 7 ︲ <:blaze:1558225209226559529> 3"
      );
    });

    it("should not include slayers section when xp is 0", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer",
        slayers: {
          xp: 0,
          slayers: {
            zombie: 5
          }
        }
      };

      const result = getLongDescription(embedData);
      expect(result).not.toContain("<:slayyyter:1558225235713593354> **Slayer XP:");
    });

    it("should handle embedData with only username gracefully", ({ expect }) => {
      expect.assertions(1);
      const embedData: EmbedData = {
        username: "TestPlayer"
      };

      const result = getLongDescription(embedData);
      expect(result).toBe("\n");
    });
  });

  describe("getGenericTitle", () => {
    it("returns default title when embedData is empty or missing username", ({ expect }) => {
      // @ts-expect-error null case
      expect(getGenericTitle(null)).toBe("SkyBlock Stats | SkyCrypt");
      expect(getGenericTitle({})).toBe("SkyBlock Stats | SkyCrypt");
    });

    it("returns formatted title with player and profile name", ({ expect }) => {
      const embedData: EmbedData = {
        username: "tiltedhoney",
        profile_cute_name: "Kiwi"
      };
      expect(getGenericTitle(embedData)).toBe("tiltedhoney (Kiwi) | SkyBlock Stats");
    });

    it("includes gamemode when not normal", ({ expect }) => {
      const embedData: EmbedData = {
        username: "ironman_steve",
        profile_cute_name: "Apple",
        game_mode: "ironman"
      };
      expect(getGenericTitle(embedData)).toBe("ironman_steve (Apple [ironman]) | SkyBlock Stats");
    });

    it("returns title without profile when profile is missing", ({ expect }) => {
      const embedData: EmbedData = {
        username: "tiltedhoney"
      };
      expect(getGenericTitle(embedData)).toBe("tiltedhoney | SkyBlock Stats");
    });
  });

  describe("getGenericDescription", () => {
    it("returns default description when embedData is empty", ({ expect }) => {
      // @ts-expect-error null case
      expect(getGenericDescription(null)).toBe("A beautiful site for sharing your SkyBlock profile 🍣");
      expect(getGenericDescription({})).toBe("A beautiful site for sharing your SkyBlock profile 🍣");
    });

    it("creates a clean, human-readable SEO summary with stats", ({ expect }) => {
      const embedData: EmbedData = {
        username: "tiltedhoney",
        profile_cute_name: "Kiwi",
        skyblock_level: 420.5,
        networth: { normal: 15200000000 },
        skills: { skillAverage: 55.4 },
        dungeons: { classAverage: 50 },
        slayers: { xp: 12000000 }
      };

      const desc = getGenericDescription(embedData);
      expect(desc).toBe(
        "Check out tiltedhoney's SkyBlock profile (Kiwi) on SkyCrypt: Level 420.50 • Networth: 15.20B • Skill Avg: 55.4 • Class Avg: 50 • Slayer XP: 12M."
      );
    });

    it("falls back to join date if no primary stats are present", ({ expect }) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-06-15T00:00:00.000Z"));

      const embedData: EmbedData = {
        username: "tiltedhoney",
        joined: new Date("2023-01-01T00:00:00.000Z").getTime()
      };

      expect(getGenericDescription(embedData)).toBe("tiltedhoney has been playing SkyBlock for 2 years on SkyCrypt.");
      vi.useRealTimers();
    });

    it("falls back to generic profile overview if joined and stats are absent", ({ expect }) => {
      const embedData: EmbedData = {
        username: "tiltedhoney"
      };

      expect(getGenericDescription(embedData)).toBe(
        "View tiltedhoney's Hypixel SkyBlock stats, skills, networth, dungeons, and gear on SkyCrypt."
      );
    });
  });
});
