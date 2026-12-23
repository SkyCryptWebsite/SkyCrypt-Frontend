import { describe, it } from "vitest";
import { schema } from "./schema";

describe.concurrent("search query schema", () => {
  it("accepts a username with a profile", ({ expect }) => {
    expect(schema.safeParse({ query: "notch/main" }).success).toBe(true);
  });

  it("rejects an invalid query with a helpful message", ({ expect }) => {
    const result = schema.safeParse({ query: "invalid@@username!!" });
    expect(result.error?.issues[0].message).toContain("valid Minecraft username or UUID");
  });
});
