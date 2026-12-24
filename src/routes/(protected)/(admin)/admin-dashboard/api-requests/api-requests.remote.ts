import { form, query, requested } from "$app/server";
import { invalid } from "@sveltejs/kit";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { audit, contains, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { apikey, apiKeyRequest, moderationCheck, user } from "#lib/server/db/schema";
import { checkOf } from "#lib/server/moderation";
import { listArgs, reviewSchema } from "#lib/shared/admin";
import type { ApiKeyRequestStatus } from "#lib/shared/constants/developer";
import { flaggedRules } from "#lib/shared/moderation";
import { reviewBlockReason } from "#lib/shared/roles";
import { getOverview } from "../admin.remote";

const reviewer = alias(user, "reviewer");

// Staff revoke an approval by disabling its key; mirrors `getEffectiveStatus`.
const effectiveStatus = sql<ApiKeyRequestStatus>`case when ${apiKeyRequest.status} = 'approved' and ${apikey.enabled} = false then 'revoked' else ${apiKeyRequest.status} end`;

const previousRequests = sql<number>`(select count(*)::int from ${apiKeyRequest} other where other.user_id = ${apiKeyRequest.userId} and other.created_at < ${apiKeyRequest.createdAt})`;

const selectRequests = () =>
  db
    .select({
      id: apiKeyRequest.id,
      name: apiKeyRequest.name,
      useCase: apiKeyRequest.useCase,
      description: apiKeyRequest.description,
      url: apiKeyRequest.url,
      keyLocation: apiKeyRequest.keyLocation,
      proof: apiKeyRequest.proof,
      status: effectiveStatus,
      reviewNote: apiKeyRequest.reviewNote,
      createdAt: apiKeyRequest.createdAt,
      reviewedAt: apiKeyRequest.reviewedAt,
      reviewerName: reviewer.name,
      previousRequests,
      scores: moderationCheck.scores,
      keyId: apikey.id,
      keyStart: apikey.start,
      keyEnabled: apikey.enabled,
      user: { id: user.id, name: user.name, image: user.image, role: user.role, createdAt: user.createdAt }
    })
    .from(apiKeyRequest)
    .innerJoin(user, eq(user.id, apiKeyRequest.userId))
    .leftJoin(reviewer, eq(reviewer.id, apiKeyRequest.reviewedBy))
    .leftJoin(apikey, eq(apikey.id, apiKeyRequest.apiKeyId))
    .leftJoin(moderationCheck, checkOf("api_key_request", apiKeyRequest.id))
    .$dynamic();

type Row = Awaited<ReturnType<typeof selectRequests>>[number];

const withReviewInfo = (staff: Parameters<typeof reviewBlockReason>[0], { scores, ...row }: Row) => ({
  ...row,
  flags: scores && flaggedRules(scores),
  reviewBlock: reviewBlockReason(staff, row.user)
});

export const listApiRequests = query(
  listArgs.extend({ status: z.enum(["pending", "approved", "denied", "revoked", "all"]).default("pending") }),
  async ({ page, size, q, status }) => {
    const { staff } = await requireStaff({ user: ["list"] });
    const where = and(
      status === "all" ? undefined : eq(effectiveStatus, status),
      q ? or(ilike(apiKeyRequest.name, contains(q)), ilike(user.name, contains(q))) : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      selectRequests()
        .where(where)
        // The pending queue is first come, first served; history shows the newest first.
        .orderBy(status === "pending" ? asc(apiKeyRequest.createdAt) : desc(apiKeyRequest.createdAt))
        .limit(size)
        .offset((page - 1) * size),
      db
        .select({ total: count() })
        .from(apiKeyRequest)
        .innerJoin(user, eq(user.id, apiKeyRequest.userId))
        .leftJoin(apikey, eq(apikey.id, apiKeyRequest.apiKeyId))
        .where(where)
    ]);
    return { total, rows: rows.map((row) => withReviewInfo(staff, row)) };
  }
);

/** One request by link, whatever the list is filtered to; `null` once the user withdrew it. */
export const getApiRequest = query(z.string().min(1), async (id) => {
  const { staff } = await requireStaff({ user: ["list"] });
  const [row] = await selectRequests().where(eq(apiKeyRequest.id, id));
  return row ? withReviewInfo(staff, row) : null;
});

export const reviewApiRequest = form(reviewSchema, async ({ id, decision, note }) => {
  const { staff } = await requireStaff({ apiAccess: ["review"] });
  const [request] = await db
    .select({ userId: apiKeyRequest.userId, role: user.role })
    .from(apiKeyRequest)
    .innerJoin(user, eq(user.id, apiKeyRequest.userId))
    .where(eq(apiKeyRequest.id, id));
  if (!request) invalid("This request no longer exists.");
  const blocked = reviewBlockReason(staff, { id: request.userId, role: request.role });
  if (blocked) invalid(blocked);

  const reviewed = await db.transaction(async (tx) => {
    // Same order as a ban, which locks the user before their requests and keys; another order could deadlock.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, request.userId)).for("no key update");
    const [row] = await tx
      .update(apiKeyRequest)
      .set({
        status: decision === "approve" ? "approved" : "denied",
        reviewNote: note || null,
        reviewedBy: staff.id,
        reviewedAt: new Date()
      })
      // Only pending requests can be reviewed, so two staff members can't both decide.
      .where(and(eq(apiKeyRequest.id, id), eq(apiKeyRequest.status, "pending")))
      .returning({ id: apiKeyRequest.id });
    if (row) {
      await audit(tx, {
        actorId: staff.id,
        action: decision === "approve" ? "api_request.approve" : "api_request.deny",
        targetUserId: request.userId,
        targetId: id,
        note
      });
    }
    return row;
  });
  if (!reviewed) invalid("Someone already reviewed this request.");
  await Promise.all([requested(listApiRequests, 1).refreshAll(), getOverview().refresh()]);
});
