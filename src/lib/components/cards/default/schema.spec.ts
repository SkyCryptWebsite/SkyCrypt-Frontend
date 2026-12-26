import { describe, it } from "vitest";
import { leaderboardsCardSchema } from "../leaderboards/schema";
import { cardConfigSchema, parseSettingsFromParams } from "./schema";

describe("parseSettingsFromParams", () => {
  it.for([
    ["#ff00AA", "#ff00AA"],
    ["red url(http://169.254.169.254/latest)", "#ffffff"],
    ["red; background: url(http://localhost:8080)", "#ffffff"],
    ["#fff", "#fff"],
    ["red", "red"]
  ])("reads the border color %s as %s", ([borderColor, expected], { expect }) => {
    for (const schema of [cardConfigSchema, leaderboardsCardSchema]) {
      expect(parseSettingsFromParams(new URLSearchParams({ borderColor }), schema).borderColor).toBe(expected);
    }
  });
});
