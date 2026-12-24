import { and, eq, isNull, or, type SQL } from "drizzle-orm";
import type { db } from "#lib/server/db";
import { apikey, apiKeyRequest, rateLimitRequest } from "#lib/server/db/schema";

type Executor = Pick<typeof db, "update">;

const CLOSED_NOTE = "Closed because your API access was revoked.";

/** Only one request per user may be pending, so one left open after a revoke would block their next one. */
const closeRateLimitRequests = (executor: Executor, where: SQL, staffId: string | null) =>
  executor
    .update(rateLimitRequest)
    .set({ status: "denied", reviewNote: CLOSED_NOTE, reviewedBy: staffId, reviewedAt: new Date() })
    .where(and(where, eq(rateLimitRequest.status, "pending")));

/** For one disabled or deleted key; requests that belong to a newer approval stay open. */
export async function closeKeyRequests(executor: Executor, accessRequestId: string | null, staffId: string) {
  if (accessRequestId)
    await closeRateLimitRequests(executor, eq(rateLimitRequest.apiKeyRequestId, accessRequestId), staffId);
}

const closedByRevoke = and(eq(rateLimitRequest.status, "denied"), eq(rateLimitRequest.reviewNote, CLOSED_NOTE));

/** Requests nobody decided yet, including those `reopenKeyRequests` would bring back. */
export const undecided = or(eq(rateLimitRequest.status, "pending"), closedByRevoke);

/** Undoes `closeKeyRequests` when the key is enabled again, so the owner isn't left with a denial nobody decided. */
export async function reopenKeyRequests(executor: Executor, accessRequestId: string | null) {
  if (!accessRequestId) return;
  await executor
    .update(rateLimitRequest)
    .set({ status: "pending", reviewNote: null, reviewedBy: null, reviewedAt: null })
    .where(and(eq(rateLimitRequest.apiKeyRequestId, accessRequestId), closedByRevoke));
}

/**
 * Takes all API access from a banned user: disables their keys, revokes an approval that has no key yet and closes
 * their open requests. Returns how many keys were disabled. `staffId` is `null` for automatic bans.
 */
export async function revokeApiAccess(executor: Executor, userId: string, staffId: string | null) {
  // First, so a key generated at this moment either finds its approval gone or is there to be disabled.
  await executor
    .update(apiKeyRequest)
    .set({ status: "revoked" })
    .where(and(eq(apiKeyRequest.userId, userId), eq(apiKeyRequest.status, "approved"), isNull(apiKeyRequest.apiKeyId)));
  const disabled = await executor
    .update(apikey)
    .set({ enabled: false })
    .where(and(eq(apikey.referenceId, userId), eq(apikey.enabled, true)))
    .returning({ id: apikey.id });
  await executor
    .update(apiKeyRequest)
    .set({
      status: "denied",
      reviewNote: "Closed because your account was banned.",
      reviewedBy: staffId,
      reviewedAt: new Date()
    })
    .where(and(eq(apiKeyRequest.userId, userId), eq(apiKeyRequest.status, "pending")));
  await closeRateLimitRequests(executor, eq(rateLimitRequest.userId, userId), staffId);
  return disabled.length;
}
