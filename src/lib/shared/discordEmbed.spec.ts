import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
import { describe, expect, it } from "vitest";
import type { EmbedData } from "#lib/shared/api/orval-generated";
import { createDiscordEmbed } from "./discordEmbed";
import { serializeInlineJson } from "./seo";

describe("discordEmbed", () => {
  it.each([
    { rank: { plusColor: "#FF5555", rankColor: "#55FFFF" }, expected: 0xff5555 },
    { rank: { rankColor: "#55ffff" }, expected: 0x55ffff },
    { rank: { plusColor: "#000000", rankColor: "#55FFFF" }, expected: 0 },
    { rank: { plusColor: "invalid", rankColor: "#55FFFF" }, expected: 0x55ffff },
    { rank: { rankColor: "#12345678" }, expected: 0x282828 },
    { rank: undefined, expected: 0x282828 }
  ])("uses the preferred valid rank color: $rank", ({ rank, expected }) => {
    expect(createDiscordEmbed({ username: "tiltedhoney", rank }).component.accent_color).toBe(expected);
  });

  it("keeps embedded JSON inside its script element", () => {
    const embed = createDiscordEmbed({ username: "</script><script>alert(1)</script>&" });
    const json = serializeInlineJson(embed);
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual(embed);
  });

  it("shows underscores in a username instead of formatting it", () => {
    const json = JSON.stringify(createDiscordEmbed({ username: "__Foo_Bar__", profile_cute_name: "Kiwi" }));
    expect(json).toContain(
      JSON.stringify("[\\_\\_Foo\\_Bar\\_\\_ (Kiwi)](https://sky.shiiyu.moe/stats/__Foo_Bar__/Kiwi)").slice(1, -1)
    );
  });

  it("uses the profile data and puts a separator directly above valid link buttons", () => {
    const embed = createDiscordEmbed({
      username: "tiltedhoney",
      profile_cute_name: "Kiwi",
      uuid: "debb9e1f6dcb4f5b83c291fd5388bb56",
      rank: { rankText: "MVP", plusText: "+" },
      skyblock_level: 620.16
    });
    const [section, separator, row] = embed.component.components;
    expect(section).toMatchObject({
      type: 9,
      components: [
        {
          content: expect.stringContaining(
            "### [ [MVP+] tiltedhoney (Kiwi)](https://sky.shiiyu.moe/stats/tiltedhoney/Kiwi)"
          )
        }
      ],
      accessory: {
        type: 11,
        media: { url: "https://nmsr.nickac.dev/bust/debb9e1f6dcb4f5b83c291fd5388bb56?y=-20" }
      }
    });
    expect(JSON.stringify(section)).toContain("Level: 620.16");
    expect(separator).toMatchObject({ type: 14 });
    expect(row).toMatchObject({
      type: 1,
      components: [
        { url: "https://sky.shiiyu.moe/stats/tiltedhoney/Kiwi?utm_source=SkyCrypt&utm_campaign=DiscordEmbed" },
        { url: PUBLIC_DISCORD_INVITE },
        {
          url: "https://plancke.io/hypixel/player/stats/tiltedhoney?utm_source=SkyCrypt&utm_campaign=DiscordEmbed"
        },
        { url: "https://eliteskyblock.com/@tiltedhoney/Kiwi?utm_source=SkyCrypt&utm_campaign=DiscordEmbed" }
      ]
    });
  });

  describe("Discord Component Embed requirements and limits", () => {
    const fullMockData: EmbedData = {
      username: "tiltedhoney",
      profile_cute_name: "Kiwi",
      game_mode: "ironman",
      uuid: "debb9e1f6dcb4f5b83c291fd5388bb56",
      rank: { rankText: "MVP", plusText: "++", rankColor: "#FFAA00", plusColor: "#FF5555" },
      skyblock_level: 420.69,
      networth: { normal: 15000000000 },
      purse: 500000000,
      bank: 1000000000,
      skills: {
        skillAverage: 55.5,
        skills: {
          combat: 60,
          farming: 60,
          fishing: 50,
          mining: 60,
          foraging: 50,
          enchanting: 60,
          alchemy: 50,
          carpentry: 50,
          runecrafting: 25,
          taming: 50,
          social: 20,
          hunting: 25
        }
      },
      dungeons: {
        classAverage: 50,
        dungeoneering: 50,
        classes: {
          healer: 50,
          mage: 50,
          berserk: 50,
          archer: 50,
          tank: 50
        }
      },
      slayers: {
        xp: 15000000,
        slayers: {
          zombie: 9,
          spider: 9,
          wolf: 9,
          enderman: 9,
          vampire: 5,
          blaze: 9
        }
      }
    };

    it("does not exceed the Discord 3000 byte limit for serialized JSON with complete profile data", () => {
      const embed = createDiscordEmbed(fullMockData);
      const json = serializeInlineJson(embed);
      const byteLength = Buffer.byteLength(json, "utf-8");

      expect(byteLength).toBeLessThanOrEqual(3000);
    });
  });
});
