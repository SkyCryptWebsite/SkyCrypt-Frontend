import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flaggedRules } from "#lib/shared/moderation";
import { checkContent, withoutLinks } from "./moderation";

const { env, saved } = vi.hoisted(() => ({ env: { OPENROUTER_API_KEY: "key" }, saved: vi.fn() }));
vi.mock("$app/env/private", () => env);
vi.mock("#lib/server/db", () => ({
  db: { insert: () => ({ values: (row: unknown) => ({ onConflictDoUpdate: () => saved(row) }) }) }
}));

const content = { type: "rate_limit_request", id: "request", userId: "user" } as const;
const clean = { vague: 0.1, commercial: 0, bulk: 0, tracking: 0, fresh: 0, language: 0 };

const answer = (scores: Record<string, number>, status = 200) => {
  const answers = Object.fromEntries(Object.entries(scores).map(([rule, noul]) => [rule, { type: "noul", noul }]));
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ answers }, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("checkContent", () => {
  beforeEach(() => {
    env.OPENROUTER_API_KEY = "key";
    saved.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("stores the scores and only uses providers that keep nothing", async () => {
    const fetch = answer(clean);
    expect(await checkContent(content, { text: "More users" })).toEqual(clean);
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ contentId: "request", scores: clean }));
    const body = String(fetch.mock.calls[0]?.[1].body);
    expect(JSON.parse(body)).toMatchObject({ provider: { zdr: true }, state: { text: "More users" } });
    expect(body).not.toContain('"user"');
  });

  it("never reports a failed or incomplete check as clean", async () => {
    const { language: _, ...incomplete } = clean;
    for (const respond of [
      () => answer(clean, 500),
      () => answer(incomplete),
      () => answer({ ...clean, vague: 7 }),
      () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))
    ]) {
      respond();
      expect(await checkContent(content, { text: "More users" })).toBeNull();
    }
    expect(saved).not.toHaveBeenCalled();

    answer(clean);
    saved.mockRejectedValue(new Error("database down"));
    expect(await checkContent(content, { text: "More users" })).toBeNull();
  });

  it("sends nothing without a key", async () => {
    env.OPENROUTER_API_KEY = "";
    const fetch = answer(clean);
    expect(await checkContent(content, { text: "More users" })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

it("withoutLinks removes links and email addresses but keeps the rest", () => {
  expect(withoutLinks("See https://github.com/me/bot, www.me.dev or mail me@example.com about v1.2")).toBe(
    "See [link] [link] or mail [link] about v1.2"
  );
});

it("flaggedRules lists likely rules first and leaves out unlikely ones", () => {
  expect(flaggedRules({ vague: 0.5, commercial: 0.49, bulk: 0.9 })).toEqual(["bulk", "vague"]);
});
