import { describe, expect, it, vi } from "vitest";
import { apiKeyRequestSchema, needsProof } from "./api-key-request";

const valid = {
  name: "My Bot",
  useCase: "discord-bot",
  url: "https://github.com/example/my-bot",
  description: "Shows SkyBlock networth for members of my guild.",
  acceptTerms: true,
  _captchaToken: "token"
};

describe("apiKeyRequestSchema", () => {
  it("accepts a complete request", () => {
    expect(apiKeyRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("requires the terms checkbox, which is omitted when unchecked", () => {
    const { acceptTerms: _, ...unchecked } = valid;
    expect(apiKeyRequestSchema.safeParse(unchecked).error?.issues[0]?.path).toEqual(["acceptTerms"]);
  });

  it("asks only mods where the key is kept", () => {
    const mod = { ...valid, useCase: "mod" };
    expect(apiKeyRequestSchema.safeParse(mod).error?.issues[0]?.path).toEqual(["keyLocation"]);
    expect(apiKeyRequestSchema.safeParse({ ...mod, keyLocation: "  " }).success).toBe(false);
    expect(apiKeyRequestSchema.safeParse({ ...mod, keyLocation: "On my Cloudflare Worker" }).success).toBe(true);
  });

  it("asks for something to look at when the link is only a GitHub profile", () => {
    for (const url of ["https://github.com/example", "https://www.github.com/example/?tab=repositories"]) {
      expect(apiKeyRequestSchema.safeParse({ ...valid, url }).error?.issues[0]?.path).toEqual(["proof"]);
      expect(apiKeyRequestSchema.safeParse({ ...valid, url, proof: "https://example.com/bot.png" }).success).toBe(true);
    }
    expect(apiKeyRequestSchema.safeParse({ ...valid, url: "https://example.com" }).success).toBe(true);
  });

  it("rejects non-web links", () => {
    expect(apiKeyRequestSchema.safeParse({ ...valid, url: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("needsProof", () => {
  it("works in browsers without URL.parse", () => {
    vi.spyOn(URL, "parse").mockImplementation(() => {
      throw new TypeError("URL.parse is not a function");
    });
    expect(needsProof("https://github.com/example")).toBe(true);
    expect(needsProof("https://github.com/example/my-bot")).toBe(false);
    expect(needsProof("")).toBe(false);
    vi.restoreAllMocks();
  });
});
