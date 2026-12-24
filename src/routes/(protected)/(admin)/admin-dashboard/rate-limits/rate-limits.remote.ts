import { form, query, requested } from "$app/server";
import { invalid } from "@sveltejs/kit";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { audit, contains, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { apikey, apiKeyRequest, moderationCheck, rateLimitRequest, user } from "#lib/server/db/schema";
import { checkOf } from "#lib/server/moderation";
import { listArgs, reviewSchema } from "#lib/shared/admin";
import { flaggedRules } from "#lib/shared/moderation";
import { reviewBlockReason } from "#lib/shared/roles";
import { getOverview } from "../admin.remote";

const reviewer = alias(user, "reviewer");

const selectRequests = () =>
  db
    .select({
      id: rateLimitRequest.id,
      requestedMax: rateLimitRequest.requestedMax,
      reason: rateLimitRequest.reason,
      status: rateLimitRequest.status,
      reviewNote: rateLimitRequest.reviewNote,
      createdAt: rateLimitRequest.createdAt,
      reviewedAt: rateLimitRequest.reviewedAt,
      reviewerName: reviewer.name,
      scores: moderationCheck.scores,
      projectName: apiKeyRequest.name,
      accessRequestId: apiKeyRequest.id,
      keyId: apikey.id,
      keyStart: apikey.start,
      accessRevoked: sql<boolean>`${apiKeyRequest.status} <> 'approved' or ${apikey.enabled} is false`,
      currentMax: apikey.rateLimitMax,
      timeWindow: apikey.rateLimitTimeWindow,
      requestCount: apikey.requestCount,
      user: { id: user.id, name: user.name, image: user.image, role: user.role }
    })
    .from(rateLimitRequest)
    .innerJoin(user, eq(user.id, rateLimitRequest.userId))
    .innerJoin(apiKeyRequest, eq(apiKeyRequest.id, rateLimitRequest.apiKeyRequestId))
    .leftJoin(apikey, eq(apikey.id, apiKeyRequest.apiKeyId))
    .leftJoin(reviewer, eq(reviewer.id, rateLimitRequest.reviewedBy))
    .leftJoin(moderationCheck, checkOf("rate_limit_request", rateLimitRequest.id))
    .$dynamic();

type Row = Awaited<ReturnType<typeof selectRequests>>[number];

const withReviewInfo = (staff: Parameters<typeof reviewBlockReason>[0], { scores, ...row }: Row) => ({
  ...row,
  flags: scores && flaggedRules(scores),
  reviewBlock: reviewBlockReason(staff, row.user)
});

export const listRateLimitRequests = query(
  listArgs.extend({ status: z.enum(["pending", "approved", "denied", "all"]).default("pending") }),
  async ({ page, size, q, status }) => {
    const { staff } = await requireStaff({ user: ["list"] });
    const where = and(
      status === "all" ? undefined : eq(rateLimitRequest.status, status),
      q ? or(ilike(user.name, contains(q)), ilike(apiKeyRequest.name, contains(q))) : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      selectRequests()
        .where(where)
        .orderBy(status === "pending" ? asc(rateLimitRequest.createdAt) : desc(rateLimitRequest.createdAt))
        .limit(size)
        .offset((page - 1) * size),
      db
        .select({ total: count() })
        .from(rateLimitRequest)
        .innerJoin(user, eq(user.id, rateLimitRequest.userId))
        .innerJoin(apiKeyRequest, eq(apiKeyRequest.id, rateLimitRequest.apiKeyRequestId))
        .where(where)
    ]);
    return { total, rows: rows.map((row) => withReviewInfo(staff, row)) };
  }
);

/** One request by link, whatever the list is filtered to. */
export const getRateLimitRequest = query(z.string().min(1), async (id) => {
  const { staff } = await requireStaff({ user: ["list"] });
  const [row] = await selectRequests().where(eq(rateLimitRequest.id, id));
  return row ? withReviewInfo(staff, row) : null;
});

export const reviewRateLimitRequest = form(reviewSchema, async ({ id, decision, note }) => {
  const { staff } = await requireStaff({ apiAccess: ["review"] });
  const [request] = await db
    .select({
      userId: rateLimitRequest.userId,
      role: user.role,
      requestedMax: rateLimitRequest.requestedMax,
      keyId: apiKeyRequest.apiKeyId,
      accessStatus: apiKeyRequest.status,
      keyEnabled: apikey.enabled
    })
    .from(rateLimitRequest)
    .innerJoin(user, eq(user.id, rateLimitRequest.userId))
    .innerJoin(apiKeyRequest, eq(apiKeyRequest.id, rateLimitRequest.apiKeyRequestId))
    .leftJoin(apikey, eq(apikey.id, apiKeyRequest.apiKeyId))
    .where(eq(rateLimitRequest.id, id));
  if (!request) invalid("This request no longer exists.");
  const blocked = reviewBlockReason(staff, { id: request.userId, role: request.role });
  if (blocked) invalid(blocked);
  if (decision === "approve" && (request.accessStatus !== "approved" || request.keyEnabled === false)) {
    invalid("This user’s API access was revoked, so there is no key to raise the limit for. Deny the request instead.");
  }

  const reviewed = await db.transaction(async (tx) => {
    // Same order as a ban, which locks the user before their requests and keys; another order could deadlock.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, request.userId)).for("no key update");
    const [row] = await tx
      .update(rateLimitRequest)
      .set({
        status: decision === "approve" ? "approved" : "denied",
        reviewNote: note || null,
        reviewedBy: staff.id,
        reviewedAt: new Date()
      })
      .where(and(eq(rateLimitRequest.id, id), eq(rateLimitRequest.status, "pending")))
      .returning({ id: rateLimitRequest.id });
    if (!row) return;
    if (decision === "approve" && request.keyId) {
      // Updated in the same transaction as the review and audit entry; regenerated keys read the approved request.
      await tx.update(apikey).set({ rateLimitMax: request.requestedMax }).where(eq(apikey.id, request.keyId));
    }
    await audit(tx, {
      actorId: staff.id,
      action: decision === "approve" ? "rate_limit.approve" : "rate_limit.deny",
      targetUserId: request.userId,
      targetId: id,
      note,
      details: { requestedMax: request.requestedMax }
    });
    return row;
  });
  if (!reviewed) invalid("Someone already reviewed this request.");
  await Promise.all([requested(listRateLimitRequests, 1).refreshAll(), getOverview().refresh()]);
});
