import { OPENAI_API_KEY, OPENROUTER_API_KEY } from "$app/env/private";
import { and, eq } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { log } from "evlog";
import { z } from "zod";
import { hasSlur, hasSwearing } from "#lib/server/bad-words";
import { db } from "#lib/server/db";
import { moderationCheck, type apiKeyRequest, type comment, type rateLimitRequest } from "#lib/server/db/schema";
import { MODERATION_POLICIES, type ModeratedContent } from "#lib/server/moderation-policies";
import { hasLink } from "#lib/shared/comments";
import type { ModerationScores } from "#lib/shared/moderation";

// A pinned version, because the questions and the flag threshold are tuned for it.
const MODEL = "typesafe/jev-1.16";

const responseSchema = z.object({
  answers: z.record(z.string(), z.object({ type: z.literal("noul"), noul: z.number().min(0).max(1) }))
});

type State = { text: string } & Record<string, string | undefined>;

/** Links and email addresses often identify the writer. */
export const withoutLinks = (text: string) => text.replace(/\S+/g, (word) => (hasLink(word) ? "[link]" : word));

async function scoreContent(type: ModeratedContent, state: State): Promise<ModerationScores> {
  const policy = MODERATION_POLICIES[type];
  const response = await fetch("https://openrouter.ai/api/v1/decisions", {
    method: "POST",
    headers: { authorization: `Bearer ${OPENROUTER_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      state,
      questions: Object.fromEntries(
        Object.entries(policy).map(([rule, question]) => [rule, { type: "noul", ...question }])
      ),
      // Only providers that keep nothing; the privacy policy promises this.
      provider: { zdr: true }
    }),
    signal: AbortSignal.timeout(5000)
  });
  // Without the body, which can repeat what the user wrote.
  if (!response.ok) throw new Error(`Moderation request failed with status ${response.status}`);
  const { answers } = responseSchema.parse(await response.json());
  return Object.fromEntries(
    Object.keys(policy).map((rule) => {
      if (!answers[rule]) throw new Error(`Moderation left out "${rule}"`);
      return [rule, answers[rule].noul];
    })
  );
}

const openAiSchema = z.object({
  results: z
    .array(
      z.object({
        category_scores: z.object({
          "self-harm": z.number(),
          "self-harm/intent": z.number(),
          "self-harm/instructions": z.number()
        })
      })
    )
    .length(1)
});

/** Catches messages Jev misses. Its other categories flag normal game talk, so they're ignored. */
async function scoreSelfHarm(text: string) {
  const response = await fetch("https://api.openai.com/v1/moderations", {
    method: "POST",
    headers: { authorization: `Bearer ${OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error(`OpenAI moderation failed with status ${response.status}`);
  const [result] = openAiSchema.parse(await response.json()).results;
  return Math.max(...Object.values(result.category_scores));
}

/** `null` means unchecked, so hold the content. Never send names, IDs or IP addresses in `state`. */
export async function checkContent(
  content: { type: ModeratedContent; id: string; userId: string },
  state: State,
  score: () => Promise<ModerationScores> = () => scoreContent(content.type, state)
): Promise<ModerationScores | null> {
  if (!OPENROUTER_API_KEY) return null;
  try {
    const scores = await score();
    const check = { model: MODEL, scores, checkedAt: new Date() };
    await db
      .insert(moderationCheck)
      .values({ contentType: content.type, contentId: content.id, userId: content.userId, ...check })
      .onConflictDoUpdate({ target: [moderationCheck.contentType, moderationCheck.contentId], set: check });
    return scores;
  } catch (error) {
    log.error({ action: "moderation.check_failed", contentType: content.type, error });
    return null;
  }
}

export const checkOf = (type: ModeratedContent, id: string | AnyPgColumn) =>
  and(eq(moderationCheck.contentType, type), eq(moderationCheck.contentId, id));

export const checkApiKeyRequest = (request: typeof apiKeyRequest.$inferSelect) =>
  checkContent(
    { type: "api_key_request", id: request.id, userId: request.userId },
    {
      text: withoutLinks(request.description),
      use_case: request.useCase,
      key_location: request.keyLocation ? withoutLinks(request.keyLocation) : undefined
    }
  );

export const checkRateLimitRequest = (request: typeof rateLimitRequest.$inferSelect) =>
  checkContent(
    { type: "rate_limit_request", id: request.id, userId: request.userId },
    { text: withoutLinks(request.reason) }
  );

export async function checkComment(row: typeof comment.$inferSelect) {
  if (!OPENAI_API_KEY || !row.userId) return null;
  const text = withoutLinks(row.text);
  return checkContent({ type: "comment", id: row.id, userId: row.userId }, { text }, async () => {
    const [scores, selfHarm] = await Promise.all([scoreContent("comment", { text }), scoreSelfHarm(text)]);
    return {
      ...scores,
      // The AI misses disguised and casual slurs.
      hate: hasSlur(row.text) ? 1 : scores.hate,
      swearing: hasSwearing(row.text) ? 1 : 0,
      self_harm: Math.max(scores.self_harm ?? 0, selfHarm),
      // Only comments from before links were refused can have one, and the AI can't open it.
      link: hasLink(row.text) ? 1 : 0
    };
  });
}
