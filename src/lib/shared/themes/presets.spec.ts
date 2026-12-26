import { describe, it } from "vitest";
import { MC_PALETTES } from "./presets";

describe.concurrent("Minecraft Palette Tests", () => {
  describe.concurrent("MC_PALETTES Structure", () => {
    it("should have all palette values as valid OKLCH strings", ({ expect }) => {
      const oklchRegex = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/;

      Object.entries(MC_PALETTES).forEach(([_paletteName, palette]) => {
        Object.entries(palette).forEach(([_code, color]) => {
          expect(color).toMatch(oklchRegex);
        });
      });
    });
  });
});
