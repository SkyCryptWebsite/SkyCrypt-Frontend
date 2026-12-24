import { describe, expect, it } from "vitest";
import { can, outranks, primaryRole, reviewBlockReason, roleRank, UserRole } from "./roles";

describe("roles", () => {
  it("follows the staff permission matrix", () => {
    const review = { apiAccess: ["review"] } as const;
    const ban = { user: ["ban"] } as const;
    const setRole = { user: ["set-role"] } as const;

    expect(can(undefined, { dashboard: ["view"] })).toBe(false);
    expect(can("trial-moderator", { dashboard: ["view"], user: ["list"] })).toBe(true);
    expect(can("trial-moderator", review)).toBe(false);
    expect(can("moderator", review)).toBe(true);
    expect(can("moderator", ban)).toBe(false);
    expect(can("head-moderator", ban)).toBe(true);
    expect(can("head-moderator", setRole)).toBe(false);
    expect(can("admin", setRole)).toBe(true);
    expect(can("admin", { user: ["impersonate"] })).toBe(false);
  });

  it("ranks comma-separated roles by their highest role", () => {
    expect(roleRank(null)).toBe(0);
    expect(roleRank("user")).toBe(0);
    expect(roleRank("user,moderator")).toBe(2);
    expect(roleRank("admin")).toBe(4);
    expect(primaryRole("moderator,head-moderator")).toBe(UserRole.HeadModerator);
    expect(can("user,moderator", { apiAccess: ["review"] })).toBe(true);
  });

  it("lets staff review requests of equals, but never their own or a superior’s", () => {
    const admin = { id: "a", role: "admin" };
    const head = { id: "h", role: "head-moderator" };
    expect(reviewBlockReason(admin, { id: "b", role: "admin" })).toBeNull();
    expect(reviewBlockReason(admin, { id: "u", role: null })).toBeNull();
    expect(reviewBlockReason(admin, admin)).toMatch(/your own/);
    expect(reviewBlockReason(head, admin)).toMatch(/higher rank/);
    expect(reviewBlockReason({ id: "t", role: "trial-moderator" }, { id: "u" })).toMatch(/not review/);
  });

  it("lets moderators review comments, but never their own", () => {
    const moderator = { id: "m", role: "moderator" };
    expect(reviewBlockReason(moderator, { id: "u" }, "comment")).toBeNull();
    expect(reviewBlockReason(moderator, moderator, "comment")).toMatch(/your own comment/);
    expect(reviewBlockReason({ id: "t", role: "trial-moderator" }, { id: "u" }, "comment")).toMatch(/not review/);
    expect(reviewBlockReason({ id: "u" }, { id: "v" }, "comment")).toMatch(/not review/);
  });

  it("only lets staff act on accounts below their rank", () => {
    const admin = { id: "a", role: "admin" };
    expect(outranks(admin, { id: "h", role: "head-moderator" })).toBe(true);
    expect(outranks(admin, { id: "b", role: "admin" })).toBe(false);
    expect(outranks(admin, { id: "a", role: "user" })).toBe(false);
  });
});
