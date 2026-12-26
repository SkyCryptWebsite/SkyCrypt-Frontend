import * as devalue from "devalue";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./defaults";
import type { ThemeV5 } from "./schema";
import { decodeTheme, encodeTheme } from "./sharing";

async function encodePayload(payload: unknown): Promise<string> {
  const json = new TextEncoder().encode(devalue.stringify(payload));
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(json);
      controller.close();
    }
  });
  const compressed = await new Response(stream.pipeThrough(new CompressionStream("deflate"))).arrayBuffer();
  return btoa(String.fromCharCode(...new Uint8Array(compressed)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

describe("Theme Sharing", () => {
  it("roundtrips a V5 theme with mode branches", async () => {
    const testTheme = {
      ...DEFAULT_THEME,
      metadata: {
        ...DEFAULT_THEME.metadata,
        id: "shared",
        name: "Shared Theme"
      },
      modes: {
        dark: {
          cssVars: {
            primary: "oklch(0.5 0.1 100)",
            accent2: "oklch(0.7 0.1 80)"
          }
        },
        light: {
          cssVars: {
            primary: "oklch(0.8 0.1 100)"
          }
        }
      }
    };

    const encoded = await encodeTheme(testTheme);

    expect(encoded).not.toContain("+");
    expect(encoded).not.toContain("/");
    expect(encoded).not.toContain("=");

    expect(await decodeTheme(encoded)).toEqual(testTheme);
  });

  it("produces compact strings for minimal changes", async () => {
    const encoded = await encodeTheme({
      ...DEFAULT_THEME,
      modes: {
        ...DEFAULT_THEME.modes,
        dark: {
          cssVars: {
            primary: "oklch(0.5 0.1 100)"
          }
        }
      }
    });

    expect(encoded.length).toBeLessThan(320);
  });

  it("still reads links that leave out everything equal to the default theme", async () => {
    const { metadata } = DEFAULT_THEME;

    expect(
      await decodeTheme(
        "eJwVx0EKgCAQBdCrxF8VDKGVmzlIm2ghKhgmhrMK8e7R272jQVwM2YI1IRcfBLx0MtTgbU3gtVODE9ltFfD276lXtvUFm04o6XZxVLMZ1KwHrdSE8wOllBn4"
      )
    ).toEqual({
      schema: 5,
      metadata,
      modes: { dark: { cssVars: { primary: "oklch(0.5 0.1 100)" } }, light: { cssVars: {} } }
    });
    expect(
      await decodeTheme(
        "eJwVx00KwjAQBtCryLeeTa31Z_ZeQMGNiEyTwQaapmRSNyF3F9_uPSvMTRoF3BGiFvFSBLwnxOTVwMdGA1UED-4JspUpZfCB8NVsIS3goRHKpFHfHQj3FDUturvOpqCeKubwmQr41KjCmT0kG_j8nwWvo-RbWD7gSyNkHdU5Wbe8zorXD4hAM2I"
      )
    ).toEqual({
      schema: 5,
      metadata: { ...metadata, id: "theme_1", author: "Someone Else", version: 3 },
      modes: { dark: { cssVars: {} }, light: { cssVars: { sidebarRing: "rebeccapurple" } } }
    });
    expect(
      await decodeTheme(
        "eJxtkc2q1EAQhV8lHEG8UJPp7vnJpOEiuHHnRnEjLmo6ZRImnYTujlwZ8gg-gwt9E1_IR5BW8Y5gbetAfeerd1dE14lnWE3wkrjhxLCG4KdGIuxxpQNd0TewO8LIXmD3BF5SNwXYw0pwS0yT3-jqpP4OCK-X2PXFjy-fvxavvn9zXRIQ3khMEkBXNBwusBVh6NsuwRq10hUuxrccIuyJIA8pcITVJm8CN_0SYWvCHHrP4ROsVgR2TsZkYLVeCTqIB2G6DK57psqjORWqNIeqKkxdmt0dCE_2XKumzgy-H8UF_pBg9Y4wcysv2F3aMC1jA6srgoyu4zFJ83Lox5yrM8zMg6QksHpPmD5KCP0vWzr7SGGRjZuGKcR8JLs9ro9Mh0KVutBK3eXtEgZYfVoJXUpztNutPLCfBynd5LfntpzH9jnf66fne4P_h9pMlnO4FWj0o0Gzy9Dnm2rG3BDVGUnpwvxhutFi9v_UNbnf2DvZ_P7a-5_D1rKK"
      )
    ).toEqual({
      schema: 5,
      metadata: { ...metadata, id: "custom-1780000000000", name: "Sushi 🍣 Nächte", author: "Tester" },
      modes: {
        dark: {
          cssVars: { primary: "oklch(0.628 0.2577 29.23)", accent2: "#4a90d9", radius: "1rem" },
          extras: {
            minecraft: { palette: "true-colors", overrides: { a: "oklch(0.5 0.1 100)" } },
            pageBackground: { url: "https://example.com/bg.png?a=1&b=2" },
            enchantedGlint: "https://example.com/glint.png"
          }
        },
        light: {
          cssVars: { background: "oklch(0.95 0.01 200)" },
          extras: { minecraft: { palette: "nice-light" } }
        }
      }
    });
  });

  it("returns null for invalid payloads", async () => {
    await expect(decodeTheme("invalid!!!")).resolves.toBeNull();
    await expect(decodeTheme("")).resolves.toBeNull();
    await expect(decodeTheme("YWJjZGVmZ2g")).resolves.toBeNull();
  });

  it("rejects imported themes with invalid ids", async () => {
    const encoded = await encodePayload({
      schema: 5,
      metadata: {
        id: "bad theme"
      }
    });

    await expect(decodeTheme(encoded)).resolves.toBeNull();
  });

  it("rejects V3 payloads", async () => {
    const legacyTheme = {
      schema: 3,
      colors: {
        icon: "oklch(0.5 0.1 100)"
      }
    };
    const base64 = await encodePayload(legacyTheme);

    await expect(decodeTheme(base64)).resolves.toBeNull();
  });

  it("roundtrips custom extras per mode", async () => {
    const testTheme: ThemeV5 = {
      ...DEFAULT_THEME,
      metadata: {
        ...DEFAULT_THEME.metadata,
        id: "shared-extras"
      },
      modes: {
        dark: {
          cssVars: {},
          extras: {
            minecraft: {
              palette: "true-colors",
              overrides: {
                a: "oklch(0.5 0.1 100)"
              }
            },
            pageBackground: {
              url: "https://example.com/bg.png"
            },
            enchantedGlint: "https://example.com/glint.png"
          }
        },
        light: {
          cssVars: {}
        }
      }
    };

    expect(await decodeTheme(await encodeTheme(testTheme))).toEqual(testTheme);
  });
});
