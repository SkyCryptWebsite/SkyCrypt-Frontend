import { command } from "$app/server";
import { error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { apiKeyRequest, comment, rateLimitRequest } from "#lib/server/db/schema";
import { checkApiKeyRequest, checkComment, checkRateLimitRequest } from "#lib/server/moderation";

/** For requests whose automatic check failed or that were sent before there was one. */
export const checkRequest = command(
  z.object({ type: z.enum(["api_key_request", "rate_limit_request", "comment"]), id: z.string().min(1) }),
  async ({ type, id }) => {
    await requireStaff(type === "comment" ? { comments: ["moderate"] } : { apiAccess: ["review"] });
    let scores;
    if (type === "api_key_request") {
      const [request] = await db
        .select()
        .from(apiKeyRequest)
        .where(and(eq(apiKeyRequest.id, id), eq(apiKeyRequest.status, "pending")));
      if (!request) error(409, "This request is no longer waiting for review.");
      scores = await checkApiKeyRequest(request);
    } else if (type === "comment") {
      const [row] = await db
        .select()
        .from(comment)
        .where(and(eq(comment.id, id), eq(comment.status, "pending")));
      if (!row) error(409, "This comment is no longer waiting for review.");
      scores = await checkComment(row);
    } else {
      const [request] = await db
        .select()
        .from(rateLimitRequest)
        .where(and(eq(rateLimitRequest.id, id), eq(rateLimitRequest.status, "pending")));
      if (!request) error(409, "This request is no longer waiting for review.");
      scores = await checkRateLimitRequest(request);
    }
    if (!scores) error(502, "The AI check failed.");
  }
);
