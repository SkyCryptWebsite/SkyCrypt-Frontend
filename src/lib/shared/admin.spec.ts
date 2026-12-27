import { describe, expect, it } from "vitest";
import { auditDetail, isBanned, reviewSchema } from "./admin";

describe("reviewSchema", () => {
  it("requires a note for denials only", () => {
    const review = (decision: "approve" | "deny", note: string) =>
      reviewSchema.safeParse({ id: "1", decision, note }).success;
    expect(review("approve", "")).toBe(true);
    expect(review("deny", "  ")).toBe(false);
    expect(review("deny", "Add a link to your project.")).toBe(true);
  });
});

describe("isBanned", () => {
  const now = new Date("2026-12-24T12:00:00Z");

  it("ignores a ban that has run out", () => {
    expect(isBanned({ banned: true, banExpires: null }, now)).toBe(true);
    expect(isBanned({ banned: true, banExpires: new Date(now.getTime() + 1) }, now)).toBe(true);
    expect(isBanned({ banned: true, banExpires: now }, now)).toBe(false);
    expect(isBanned({ banned: null, banExpires: null }, now)).toBe(false);
  });
});

describe("auditDetail", () => {
  const now = new Date("2026-12-24T12:00:00Z");

  it("summarizes details and tolerates missing ones", () => {
    expect(auditDetail("user.set_role", { from: "user", to: "head-moderator" }, now)).toBe("User → Head moderator");
    expect(auditDetail("api_key.update", { name: "Bot" }, now)).toBe("Bot · Scopes: none");
    expect(auditDetail("user.ban", { duration: "gone" }, now)).toBeNull();
    expect(auditDetail("api_key.rate_limit", null, now)).toBeNull();
  });

  it("tells a scheduled post from one that went live", () => {
    expect(auditDetail("post.publish", { publishedAt: "2026-12-30T12:00:00Z" }, now)).toBe("Scheduled for 30 Dec 2026");
    expect(auditDetail("post.publish", { publishedAt: "2026-12-24T12:00:00Z" }, now)).toBeNull();
    expect(auditDetail("post.publish", { publishedAt: "2026-12-24T12:00:00.040Z" }, now)).toBeNull();
    expect(auditDetail("post.publish", {}, now)).toBeNull();
  });
});
