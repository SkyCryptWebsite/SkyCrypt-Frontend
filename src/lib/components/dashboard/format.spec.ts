import { describe, expect, it } from "vitest";
import { formatMinutes } from "./format";

describe("formatMinutes", () => {
  it.each([
    [60_000, "1 minute"],
    [90_000, "1.5 minutes"],
    [300_000, "5 minutes"]
  ])("shows %i ms as %s", (ms, text) => {
    expect(formatMinutes(ms)).toBe(text);
  });
});
