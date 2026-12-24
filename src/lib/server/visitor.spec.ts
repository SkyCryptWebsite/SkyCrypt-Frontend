import { describe, expect, it } from "vitest";
import { isBrowserVisit } from "./visitor";

const chrome = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const visit = (headers: Record<string, string>) => isBrowserVisit(new Headers(headers));

describe("isBrowserVisit", () => {
  it("accepts a page opened in a browser", () => {
    expect(visit({ "sec-fetch-dest": "document", "user-agent": chrome, "x-verified-bot": "false" })).toBe(true);
  });

  it("counts everything else as a crawler", () => {
    expect(visit({ "user-agent": chrome })).toBe(false);
    expect(visit({ "sec-fetch-dest": "document", "user-agent": chrome, "x-verified-bot": "true" })).toBe(false);
    expect(visit({ "sec-fetch-dest": "document", "user-agent": chrome, "x-known-bot": "true" })).toBe(false);
    for (const agent of [
      "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "facebookexternalhit/1.1",
      "WhatsApp/2.23.20.0",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"
    ]) {
      expect(visit({ "sec-fetch-dest": "document", "user-agent": agent }), agent).toBe(false);
    }
  });
});
