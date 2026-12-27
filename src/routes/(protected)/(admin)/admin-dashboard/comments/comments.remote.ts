import { form, query, requested } from "$app/server";
import { invalid } from "@sveltejs/kit";
import { and, asc, count, desc, eq, ilike, ne, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { audit, contains, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { comment, moderationCheck, post, user } from "#lib/server/db/schema";
import { checkOf } from "#lib/server/moderation";
import { listArgs, reviewSchema } from "#lib/shared/admin";
import type { CommentStatus } from "#lib/shared/comments";
import { flaggedRules } from "#lib/shared/moderation";
import { reviewBlockReason } from "#lib/shared/roles";
import { getOverview } from "../admin.remote";

const reviewer = alias(user, "reviewer");

const selectComments = () =>
  db
    .select({
      id: comment.id,
      text: comment.text,
      status: comment.status,
      reviewNote: comment.reviewNote,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      reviewedAt: comment.reviewedAt,
      reviewerName: reviewer.name,
      scores: moderationCheck.scores,
      isReply: comment.parentId,
      post: { slug: post.slug, title: post.title },
      user: { id: user.id, name: user.name, image: user.image, role: user.role }
    })
    .from(comment)
    .innerJoin(user, eq(user.id, comment.userId))
    .innerJoin(post, eq(post.id, comment.postId))
    .leftJoin(reviewer, eq(reviewer.id, comment.reviewedBy))
    .leftJoin(moderationCheck, checkOf("comment", comment.id))
    .$dynamic();

type Row = Awaited<ReturnType<typeof selectComments>>[number];

const withReviewInfo = (staff: Parameters<typeof reviewBlockReason>[0], { scores, status, isReply, ...row }: Row) => ({
  ...row,
  // The join on the author leaves deleted comments out.
  status: status as Exclude<CommentStatus, "deleted">,
  isReply: !!isReply,
  flags: scores && flaggedRules(scores),
  reviewBlock: reviewBlockReason(staff, row.user, "comment")
});

export const listComments = query(
  listArgs.extend({ status: z.enum(["pending", "approved", "denied", "all"]).default("pending") }),
  async ({ page, size, q, status }) => {
    const { staff } = await requireStaff({ user: ["list"] });
    const where = and(
      status === "all" ? ne(comment.status, "deleted") : eq(comment.status, status),
      q
        ? or(ilike(user.name, contains(q)), ilike(comment.text, contains(q)), ilike(post.title, contains(q)))
        : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      selectComments()
        .where(where)
        .orderBy(status === "pending" ? asc(comment.createdAt) : desc(comment.createdAt))
        .limit(size)
        .offset((page - 1) * size),
      db
        .select({ total: count() })
        .from(comment)
        .innerJoin(user, eq(user.id, comment.userId))
        .innerJoin(post, eq(post.id, comment.postId))
        .where(where)
    ]);
    return { total, rows: rows.map((row) => withReviewInfo(staff, row)) };
  }
);

/** One comment by link, whatever the list is filtered to. */
export const getComment = query(z.string().min(1), async (id) => {
  const { staff } = await requireStaff({ user: ["list"] });
  const [row] = await selectComments().where(eq(comment.id, id));
  return row ? withReviewInfo(staff, row) : null;
});

export const reviewComment = form(reviewSchema, async ({ id, decision, note }) => {
  const { staff } = await requireStaff({ comments: ["moderate"] });
  const [row] = await db
    .select({ id: user.id, role: user.role })
    .from(comment)
    .innerJoin(user, eq(user.id, comment.userId))
    .where(eq(comment.id, id));
  if (!row) invalid("This comment no longer exists.");
  const blocked = reviewBlockReason(staff, row, "comment");
  if (blocked) invalid(blocked);

  const reviewed = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(comment)
      .set({
        status: decision === "approve" ? "approved" : "denied",
        reviewNote: note || null,
        reviewedBy: staff.id,
        reviewedAt: new Date()
      })
      .where(and(eq(comment.id, id), eq(comment.status, "pending")))
      .returning({ id: comment.id });
    if (updated) {
      await audit(tx, {
        actorId: staff.id,
        action: decision === "approve" ? "comment.approve" : "comment.deny",
        targetUserId: row.id,
        targetId: id,
        note
      });
    }
    return updated;
  });
  if (!reviewed) invalid("Someone already reviewed this comment.");
  await Promise.all([requested(listComments, 1).refreshAll(), getOverview().refresh()]);
});
