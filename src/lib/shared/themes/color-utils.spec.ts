import { describe, it } from "vitest";
import { oklchToHex } from "./color-utils";

describe("oklchToHex", () => {
  it("should return #000000 for invalid input", ({ expect }) => {
    expect(oklchToHex("not-a-color")).toBe("#000000");
    expect(oklchToHex("")).toBe("#000000");
    expect(oklchToHex("rgb(255, 0, 0)")).not.toBe("#000000");
  });
});
