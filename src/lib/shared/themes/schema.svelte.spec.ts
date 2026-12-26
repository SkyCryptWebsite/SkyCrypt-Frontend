import { describe, it } from "vitest";
import { DEFAULT_THEME } from "./defaults";
import { themeV5Schema } from "./schema";

describe.concurrent("Theme V5 Schema Validation", () => {
  describe.concurrent("themeV5Schema", () => {
    it("parses a valid full theme", ({ expect }) => {
      expect(themeV5Schema.safeParse(DEFAULT_THEME).success).toBe(true);
    });

    it("rejects an invalid color", ({ expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        modes: {
          ...DEFAULT_THEME.modes,
          dark: {
            cssVars: {
              primary: "not-a-color"
            }
          }
        }
      });

      expect(result.success).toBe(false);
    });

    it.for([
      ["primary", "red /*"],
      ["primary", "red /*/;}body{display:none}/*"],
      ["primary", "rgb(0 0 0"],
      ["primary", 'var(--x,")'],
      ["primary", "var(--x,\\)"],
      ["radius", "1rem;}body{display:none}"],
      ["radius", "calc(1rem"]
    ])("rejects a %s that could end its CSS rule: %s", ([key, value], { expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        modes: { ...DEFAULT_THEME.modes, dark: { cssVars: { [key]: value } } }
      });

      expect(result.success).toBe(false);
    });

    it("rejects an HTTP page background URL", ({ expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        modes: {
          ...DEFAULT_THEME.modes,
          light: {
            cssVars: {},
            extras: {
              pageBackground: {
                url: "http://example.com/bg.jpg"
              }
            }
          }
        }
      });

      expect(result.success).toBe(false);
    });

    it("rejects V4-style top-level mode and css vars", ({ expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        mode: "dark",
        cssVars: {
          primary: "oklch(0.5 0.1 100)"
        }
      });

      expect(result.success).toBe(false);
    });

    it("rejects invalid Minecraft override keys", ({ expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        modes: {
          ...DEFAULT_THEME.modes,
          dark: {
            cssVars: {},
            extras: {
              minecraft: {
                palette: "nice-light",
                overrides: {
                  z: "oklch(0.5 0.1 100)"
                }
              }
            }
          }
        }
      });

      expect(result.success).toBe(false);
    });

    it("accepts generated lowercase theme ids", ({ expect }) => {
      for (const id of ["custom-1780000000000", "custom_theme-1", "theme1"]) {
        expect(
          themeV5Schema.safeParse({
            ...DEFAULT_THEME,
            metadata: {
              ...DEFAULT_THEME.metadata,
              id
            }
          }).success
        ).toBe(true);
      }
    });

    it("rejects unsafe theme ids", ({ expect }) => {
      for (const id of ["BadTheme", "bad theme", "bad[theme]", 'bad"theme', "_preview"]) {
        expect(
          themeV5Schema.safeParse({
            ...DEFAULT_THEME,
            metadata: {
              ...DEFAULT_THEME.metadata,
              id
            }
          }).success
        ).toBe(false);
      }
    });

    it("requires both mode definitions", ({ expect }) => {
      const result = themeV5Schema.safeParse({
        ...DEFAULT_THEME,
        modes: {
          dark: {
            cssVars: {}
          }
        }
      });

      expect(result.success).toBe(false);
    });
  });
});
