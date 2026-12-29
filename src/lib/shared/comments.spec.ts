import { describe, expect, it } from "vitest";
import { commentText, hasLink, MAX_COMMENT_LENGTH } from "./comments";

describe("commentText", () => {
  it("removes characters that hide words, but keeps emojis and line breaks", () => {
    expect(commentText.parse("  s\u200Bc\u00ADam\u202E \r\n\n\n\nnice 👨‍👩‍👧 ")).toBe("scam \n\nnice 👨‍👩‍👧");
    expect(commentText.parse("I \u2764\uFE0F \u041C\u043E\u0441\u043A\u0432\u0430")).toBe(
      "I \u2764\uFE0F \u041C\u043E\u0441\u043A\u0432\u0430"
    );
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
    "bit.ly/3xyz",
    "example.club",
    "example.click",
    "example.ai",
    "example.eu",
    "203.0.113.7:25565",
    "203.0.113.7",
    "example\uFF0Ecom",
    "example\u3002com",
    "example\u2024com",
    "example.c\u043Em",
    "example.\uFF43\uFF4F\uFF4D",
    "example.\u1D04\u1D0F\u1D0D",
    ...["\u200C", "\u200D", "\u034F", "\u3164", "\u180E", "\uFE0F", "\u{E0063}"].map(
      (hidden) => `example.c${hidden}om`
    ),
    "example(dot)com",
    "example [dot] com",
    "example dot com",
    "example .com",
    "example\n.com",
    "b\u00FCcher.example\u0301.com",
    "look...example.com"
  ])("finds the link in %j, also inside a friendly comment", (text) => {
    expect(hasLink(text)).toBe(true);
    expect(hasLink(`great update! I compared my stats on ${text} and they match`)).toBe(true);
  });

  it.each([
    "Update 1.2.3 is great",
    "works on 1.20.4 and v1.2.3.4",
    "I like it.It works",
    "great update.so good",
    "great update.best one yet",
    "great update .top tier",
    "12.5m coins/hour",
    "I have 1.500.000.000 or 1.000.000.000 coins",
    "wait...what",
    "wait ...lol",
    "there's no green dot online",
    "e.g. this and/or that"
  ])("finds none in %j", (text) => expect(hasLink(text)).toBe(false));
});
