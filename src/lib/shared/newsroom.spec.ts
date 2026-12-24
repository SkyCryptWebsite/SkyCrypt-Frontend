import { describe, expect, it } from "vitest";
import { bannerData, excerpt, livePublishDate, offlinePublishDate } from "./newsroom";

describe("livePublishDate", () => {
  const now = new Date("2026-12-24T12:00:00Z");

  it("brings a scheduled post forward and keeps the date of one that is live", () => {
    const past = new Date("2026-12-01T12:00:00Z");
    expect(livePublishDate(new Date("2027-01-01T12:00:00Z"), now)).toEqual(now);
    expect(livePublishDate(null, now)).toEqual(now);
    expect(livePublishDate(past, now)).toEqual(past);
  });
});

describe("offlinePublishDate", () => {
  const now = new Date("2026-12-24T12:00:00Z");

  it("drops a cancelled schedule but keeps the date of a post that was live", () => {
    const past = new Date("2026-12-01T12:00:00Z");
    expect(offlinePublishDate(new Date("2027-01-01T12:00:00Z"), now)).toBeNull();
    expect(offlinePublishDate(past, now)).toEqual(past);
  });
});

describe("excerpt", () => {
  const paragraph = (...texts: string[]) => ({
    type: "paragraph",
    content: texts.map((text) => ({ type: "text", text }))
  });

  it("separates blocks but not formatting inside a word", () => {
    expect(excerpt({ type: "doc", content: [paragraph("Main", "tenance"), paragraph("tonight")] })).toBe(
      "Maintenance tonight"
    );
  });

  it("cuts long text", () => {
    expect(excerpt({ type: "doc", content: [paragraph("one two three")] }, 8)).toBe("one two…");
  });
});

describe("bannerData", () => {
  const banner = (text?: string, end: { enabled?: boolean; endsAt?: Date } = {}) =>
    bannerData.safeParse({
      content: { type: "doc", content: [{ type: "paragraph", content: text ? [{ type: "text", text }] : [] }] },
      variant: "info",
      dismissible: true,
      enabled: true,
      startsAt: null,
      endsAt: null,
      ...end
    }).success;

  it("rejects banners without text", () => {
    expect(banner()).toBe(false);
    expect(banner("  ")).toBe(false);
    expect(banner("Maintenance tonight")).toBe(true);
  });

  it("rejects an enabled banner that is already over", () => {
    const endsAt = new Date(Date.now() - 1000);
    expect(banner("Over", { endsAt })).toBe(false);
    expect(banner("Over", { endsAt, enabled: false })).toBe(true);
    expect(banner("On", { endsAt: new Date(Date.now() + 60_000) })).toBe(true);
  });
});
