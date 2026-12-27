import { command, getRequestEvent, query, requested } from "$app/server";
import { error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { audit, requireStaff } from "#lib/server/admin";
import { auth } from "#lib/server/auth";
import {
  deleteComments,
  getReactions,
  locateComment,
  isPostLive,
  listComments,
  publishIfClean
} from "#lib/server/comments";
import { db } from "#lib/server/db";
import { comment, moderationCheck, reaction, user } from "#lib/server/db/schema";
import { checkOf } from "#lib/server/moderation";
import { allowAction } from "#lib/server/rate-limit";
import { reviewNote } from "#lib/shared/admin";
import { commentSort, commentsView, commentText, OPPOSITES, REACTION_NAMES } from "#lib/shared/comments";
import { reviewBlockReason } from "#lib/shared/roles";

const MINUTE = 60_000;
const MAX_WAITING = 10;

/** Loads a fresh session, so a ban or sign-out applies right away instead of when the cookie cache expires. */
async function requireUser() {
  const { request } = getRequestEvent();
  const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
  if (!session) error(401, "Sign in to join in.");
  return session.user;
}

const viewer = () => getRequestEvent().locals.user ?? undefined;

export const getPostReactions = query(z.string().min(1), async (postId) => {
  if (!(await isPostLive(postId))) error(404, "Post not found.");
  const reader = viewer();
  return { signedIn: !!reader, reactions: await getReactions({ postId }, reader) };
});

export const getComments = query(commentsView.extend({ postId: z.string().min(1) }), async ({ postId, ...view }) => {
  if (!(await isPostLive(postId))) error(404, "Post not found.");
  const reader = viewer();
  return { signedIn: !!reader, ...(await listComments(postId, view, reader)) };
});

export const react = command(
  z.union([
    z.object({ postId: z.string().min(1), reaction: z.enum(REACTION_NAMES), on: z.boolean() }).strict(),
    z.object({ commentId: z.string().min(1), reaction: z.enum(REACTION_NAMES), on: z.boolean() }).strict()
  ]),
  async ({ reaction: name, on, ...target }) => {
    const reader = await requireUser();
    const userId = reader.id;
    if (!allowAction(`react:${userId}`, 60, MINUTE)) error(429, "You’re reacting too fast. Wait a minute.");
    let postId = "postId" in target ? target.postId : "";
    if ("commentId" in target) {
      const [row] = await db
        .select({ postId: comment.postId })
        .from(comment)
        .where(and(eq(comment.id, target.commentId), eq(comment.status, "approved")));
      if (!row) error(404, "This comment is gone.");
      postId = row.postId;
    }
    if (!(await isPostLive(postId))) error(404, "Post not found.");

    const mine = (reactionName: typeof name) =>
      and(
        eq(reaction.userId, userId),
        "postId" in target ? eq(reaction.postId, target.postId) : eq(reaction.commentId, target.commentId),
        eq(reaction.reaction, reactionName)
      );
    const opposite = OPPOSITES[name];
    if (on) {
      await db.transaction(async (tx) => {
        if (opposite) await tx.delete(reaction).where(mine(opposite));
        await tx
          .insert(reaction)
          .values({ userId, ...target, reaction: name })
          .onConflictDoNothing();
      });
    } else {
      await db.delete(reaction).where(mine(name));
    }
    return getReactions(target, reader);
  }
);

export const addComment = command(
  z.object({
    postId: z.string().min(1),
    parentId: z.string().min(1).optional(),
    text: commentText,
    /** The order the reader uses, to find the new comment in it. */
    sort: commentSort
  }),
  async ({ postId, parentId, text, sort }) => {
    const reader = await requireUser();
    const userId = reader.id;
    if (!(await isPostLive(postId))) error(404, "Post not found.");
    if (parentId) {
      const parent = and(eq(comment.id, parentId), eq(comment.postId, postId));
      if (!(await db.$count(comment, and(parent, eq(comment.status, "approved"))))) {
        error(409, "The comment you’re replying to is gone.");
      }
    }
    const waiting = await db.$count(comment, and(eq(comment.userId, userId), eq(comment.status, "pending")));
    if (waiting >= MAX_WAITING) error(429, "Several of your comments are still waiting for review. Try again later.");
    if (!allowAction(`comment:${userId}`, 5, 5 * MINUTE)) {
      error(429, "You’re commenting too fast. Try again in a few minutes.");
    }

    const [created] = await db
      .insert(comment)
      .values({ id: crypto.randomUUID(), postId, parentId, userId, text })
      .returning();
    const status = await publishIfClean(created);
    getRequestEvent().locals.log.set({ comment: { action: "added", id: created.id, status } });
    await requested(getComments, 1).refreshAll();
    return { id: created.id, status, place: await locateComment(created, sort, reader) };
  }
);

export const editComment = command(z.object({ id: z.string().min(1), text: commentText }), async ({ id, text }) => {
  const { id: userId } = await requireUser();
  if (!allowAction(`comment:${userId}`, 5, 5 * MINUTE)) {
    error(429, "You’re editing too fast. Try again in a few minutes.");
  }
  // Only published comments: staff must never approve a text that changed while they read it.
  const edited = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(comment)
      .set({ text, status: "pending", editedAt: new Date(), reviewedBy: null, reviewedAt: null, reviewNote: null })
      .where(and(eq(comment.id, id), eq(comment.userId, userId), eq(comment.status, "approved")))
      .returning();
    // If the new check fails, staff would see the result of the old text.
    if (row) await tx.delete(moderationCheck).where(checkOf("comment", id));
    return row;
  });
  if (!edited) error(409, "This comment can’t be edited right now.");
  const status = await publishIfClean(edited);
  getRequestEvent().locals.log.set({ comment: { action: "edited", id, status } });
  await requested(getComments, 1).refreshAll();
  return { status };
});

export const deleteComment = command(z.string().min(1), async (id) => {
  const { id: userId } = await requireUser();
  const deleted = await db.transaction((tx) => deleteComments(tx, and(eq(comment.id, id), eq(comment.userId, userId))));
  if (!deleted) error(404, "This comment is already gone.");
  await requested(getComments, 1).refreshAll();
});

/** Takes down a published comment. Its author still sees it, with the note. */
export const removeComment = command(
  z.object({ id: z.string().min(1), note: reviewNote.pipe(z.string().min(1, "Tell the author why.")) }),
  async ({ id, note }) => {
    const { staff } = await requireStaff({ comments: ["moderate"] });
    const [row] = await db
      .select({ author: { id: user.id, role: user.role } })
      .from(comment)
      .innerJoin(user, eq(user.id, comment.userId))
      .where(eq(comment.id, id));
    if (!row) error(404, "This comment is already gone.");
    const blocked = reviewBlockReason(staff, row.author, "comment");
    if (blocked) error(403, blocked);
    await db.transaction(async (tx) => {
      const [removed] = await tx
        .update(comment)
        .set({ status: "denied", reviewNote: note, reviewedBy: staff.id, reviewedAt: new Date() })
        .where(and(eq(comment.id, id), eq(comment.status, "approved")))
        .returning({ id: comment.id });
      if (!removed) error(409, "This comment isn’t published anymore.");
      await audit(tx, { actorId: staff.id, action: "comment.remove", targetUserId: row.author.id, targetId: id, note });
    });
    await requested(getComments, 1).refreshAll();
  }
);
