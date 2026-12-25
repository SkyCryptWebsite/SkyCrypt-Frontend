import { describe, it } from "vitest";
import { hexToOklch, oklchToHex } from "./color-utils";

describe.concurrent("Color Utils (culori-based)", () => {
  describe.concurrent("hexToOklch", () => {
    it("should convert pure white to achromatic", ({ expect }) => {
      const result = hexToOklch("#ffffff");
      expect(result).toBe("oklch(1 0 0)");
    });

    it("should output absolute L format (0-1), not percentage", ({ expect }) => {
      expect(hexToOklch("#ff0000")).toBe("oklch(0.628 0.2577 29.23)");
    });
  });

  describe.concurrent("oklchToHex", () => {
    it("should return #000000 for invalid input", ({ expect }) => {
      expect(oklchToHex("not-a-color")).toBe("#000000");
      expect(oklchToHex("")).toBe("#000000");
      expect(oklchToHex("rgb(255, 0, 0)")).not.toBe("#000000");
    });
  });

  it("keeps enough precision to round-trip a hex color", ({ expect }) => {
    for (const hex of ["#808080", "#ff8c00", "#4a90d9", "#9b59b6"]) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });
});
