import { describe, expect, it } from "vitest";
import { commentText, hasLink, MAX_COMMENT_LENGTH } from "./comments";

describe("commentText", () => {
  it("removes characters that hide words, but keeps emojis and line breaks", () => {
    expect(commentText.parse("  s\u200Bc\u00ADam\u202E \r\n\n\n\nnice 👨‍👩‍👧 ")).toBe("scam \n\nnice 👨‍👩‍👧");
  });

  it("refuses text that is empty after cleaning, or too long", () => {
    expect(commentText.safeParse(" \u200B\u2060 ").success).toBe(false);
    expect(commentText.safeParse("a".repeat(MAX_COMMENT_LENGTH)).success).toBe(true);
    expect(commentText.safeParse("a".repeat(MAX_COMMENT_LENGTH + 1)).success).toBe(false);
  });

  it("refuses links, also ones hidden with invisible characters", () => {
    expect(commentText.safeParse("See https://example.com").success).toBe(false);
    expect(commentText.safeParse("join discord\u200B.gg/abc").success).toBe(false);
  });

  it("doesn’t look for links in text that is too long, which would block the server", () => {
    expect(commentText.safeParse("-".repeat(400_000)).error?.issues).toHaveLength(1);
  });
});

describe("hasLink", () => {
  it.each([
    "https://example.com",
    "go to www.example.shop now",
    "discord.gg/abc",
    "free coins at best-coins.store!",
    "Example.COM",
    "me@example.com",
    "bit.ly/3xyz"
  ])("finds the link in %j", (text) => expect(hasLink(text)).toBe(true));

  it.each(["Update 1.2.3 is great", "I like it.It works", "12.5m coins/hour", "wait...what", "e.g. this and/or that"])(
    "finds none in %j",
    (text) => expect(hasLink(text)).toBe(false)
  );
});
