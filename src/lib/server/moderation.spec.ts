import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { commentText } from "#lib/shared/comments";
import { flaggedRules } from "#lib/shared/moderation";
import { checkComment, checkContent, withoutLinks } from "./moderation";
import { MODERATION_POLICIES } from "./moderation-policies";

const { env, saved } = vi.hoisted(() => ({
  env: { OPENROUTER_API_KEY: "key", OPENAI_API_KEY: "key" },
  saved: vi.fn()
}));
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

describe("checkComment", () => {
  const cleanComment = Object.fromEntries(Object.keys(MODERATION_POLICIES.comment).map((rule) => [rule, 0]));
  const row = (text: string) => ({ id: "comment", userId: "user", text }) as Parameters<typeof checkComment>[0];
  const answers = (selfHarm: number, openAiStatus = 200) => {
    const fetch = vi.fn(async (url: string, _init: RequestInit) =>
      url.includes("openai.com")
        ? Response.json(
            {
              results: [
                { category_scores: { "self-harm": 0, "self-harm/intent": selfHarm, "self-harm/instructions": 0 } }
              ]
            },
            { status: openAiStatus }
          )
        : Response.json({
            answers: Object.fromEntries(
              Object.entries(cleanComment).map(([rule, noul]) => [rule, { type: "noul", noul }])
            )
          })
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };

  beforeEach(() => {
    env.OPENROUTER_API_KEY = env.OPENAI_API_KEY = "key";
    saved.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("flags self-harm only OpenAI noticed, and nothing in a clean comment", async () => {
    answers(0.4);
    expect(flaggedRules((await checkComment(row("text")))!)).toEqual(["self_harm"]);
    answers(0.01);
    expect(flaggedRules((await checkComment(row("text")))!)).toEqual([]);
  });

  it("flags links, but sends neither them nor the author", async () => {
    const fetch = answers(0);
    expect(flaggedRules((await checkComment(row("See https://example.com/me")))!)).toEqual(["link"]);
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [, init] of fetch.mock.calls) {
      expect(String(init.body)).toContain("See [link]");
      expect(String(init.body)).not.toMatch(/example\.com|"user"/);
    }
  });

  it.each([
    ["yo my n1gga, nice stats", "hate"],
    ["there's a chink in the armor of this build", "hate"],
    ["this update is fucking great", "swearing"]
  ])("holds %j for staff even when the AI finds nothing", async (text, rule) => {
    answers(0);
    expect(commentText.safeParse(text).success).toBe(true);
    expect(flaggedRules((await checkComment(row(text)))!)).toEqual([rule]);
  });

  it.each([
    "I'm from Niger, any locals playing?",
    "greetings from Pakistan",
    "spicy take: the old layout was better",
    "fire retardant armor when",
    "I live in Scunthorpe, any locals playing?",
    "assassin class is so underrated",
    "I'm black and I love this community",
    "black dye prices are crazy",
    "I reported someone for calling me the n-word",
    "skill issue lol",
    "Selling my Hyperion for 900m coins, message me in game",
    "works on 1.20.4",
    "great update.so good"
  ])("neither refuses nor holds %j", async (text) => {
    answers(0);
    expect(commentText.safeParse(text).success).toBe(true);
    expect(flaggedRules((await checkComment(row(text)))!)).toEqual([]);
  });

  it("counts as unchecked when either service is missing or fails", async () => {
    answers(0, 500);
    expect(await checkComment(row("text"))).toBeNull();
    for (const key of ["OPENAI_API_KEY", "OPENROUTER_API_KEY"] as const) {
      env.OPENROUTER_API_KEY = env.OPENAI_API_KEY = "key";
      env[key] = "";
      const fetch = answers(0);
      expect(await checkComment(row("text")), key).toBeNull();
      expect(fetch, key).not.toHaveBeenCalled();
    }
    expect(saved).not.toHaveBeenCalled();
  });
});

it("withoutLinks removes links and email addresses but keeps the rest", () => {
  expect(withoutLinks("See https://github.com/me/bot, www.me.dev or mail me@example.com about v1.2")).toBe(
    "See [link] [link] or mail [link] about v1.2"
  );
  expect(withoutLinks("It’s at github.com/johndoe/bot, discord.gg/abc123\nand johndoe.dev for v1.2")).toBe(
    "It’s at [link] [link]\nand [link] for v1.2"
  );
  expect(withoutLinks("A .NET and Node.js bot on example.club or 203.0.113.7:25565, 1.20.4 only.So good")).toBe(
    "A .NET and Node.js bot on [link] or [link] 1.20.4 only.So good"
  );
});

it("flaggedRules lists likely rules first and leaves out unlikely ones", () => {
  expect(flaggedRules({ vague: 0.5, commercial: 0.49, bulk: 0.9 })).toEqual(["bulk", "vague"]);
});
