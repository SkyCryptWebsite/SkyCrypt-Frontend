import { OPENROUTER_API_KEY } from "$app/env/private";
import { and, eq } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { log } from "evlog";
import { z } from "zod";
import { db } from "#lib/server/db";
import { moderationCheck, type apiKeyRequest, type rateLimitRequest } from "#lib/server/db/schema";
import { MODERATION_POLICIES, type ModeratedContent } from "#lib/server/moderation-policies";
import type { ModerationScores } from "#lib/shared/moderation";

// A pinned version, because the questions and the flag threshold are tuned for it.
const MODEL = "typesafe/jev-1.16";

const responseSchema = z.object({
  answers: z.record(z.string(), z.object({ type: z.literal("noul"), noul: z.number().min(0).max(1) }))
});

type State = { text: string } & Record<string, string | undefined>;

/** Links and email addresses often identify the writer. */
export const withoutLinks = (text: string) => text.replace(/\b(?:https?:\/\/|www\.)\S+|\S+@\S+\.\S+/gi, "[link]");

export async function scoreContent(type: ModeratedContent, state: State): Promise<ModerationScores> {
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

/**
 * Checks saved content and stores the scores for staff. `null` means it wasn't checked: anything that publishes on a
 * clean check must hold the content then. Never send names, IDs or IP addresses in `state`.
 */
export async function checkContent(
  content: { type: ModeratedContent; id: string; userId: string },
  state: State
): Promise<ModerationScores | null> {
  if (!OPENROUTER_API_KEY) return null;
  try {
    const scores = await scoreContent(content.type, state);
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
