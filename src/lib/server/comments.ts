import type { PublicProfile } from "$types";
import { and, count, eq, inArray, isNotNull, ne, notInArray, sql, type SQL } from "drizzle-orm";
import { arrangeComments, findComment, type VotedComment } from "#lib/server/comment-order";
import { db } from "#lib/server/db";
import { comment, moderationCheck, post, reaction, user } from "#lib/server/db/schema";
import { checkComment } from "#lib/server/moderation";
import { isLive } from "#lib/server/newsroom";
import { getPublicProfiles } from "#lib/server/public-profile";
import {
  REACTION_NAMES,
  type CommentSort,
  type CommentStatus,
  type CommentsView,
  type ReactionSummary
} from "#lib/shared/comments";
import { flaggedRules } from "#lib/shared/moderation";
import { reviewBlockReason, roleRank } from "#lib/shared/roles";

type Viewer = { id: string; role?: string | null } | undefined;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const NAMES_SHOWN = 10;

export interface CommentView {
  id: string;
  /** "unavailable" keeps the place of a comment only its replies are left of. */
  status: Exclude<CommentStatus, "deleted"> | "unavailable";
  text: string;
  /** Why staff removed it, for its author. */
  reviewNote: string | null;
  createdAt: Date;
  edited: boolean;
  author: PublicProfile | null;
  byStaff: boolean;
  mine: boolean;
  canRemove: boolean;
  reactions: ReactionSummary[];
}

export async function isPostLive(postId: string) {
  return (await db.$count(post, and(eq(post.id, postId), isLive()))) > 0;
}

function loadReactions(target: typeof reaction.postId | typeof reaction.commentId, ids: string[], viewer: Viewer) {
  if (!ids.length) return [];
  return db
    .select({
      targetId: sql<string>`${target}`,
      reaction: reaction.reaction,
      count: count(),
      mine: viewer ? sql<boolean>`bool_or(${reaction.userId} = ${viewer.id})` : sql<boolean>`false`,
      userIds: sql<
        string[]
      >`(array_agg(${reaction.userId} order by ${reaction.createdAt} desc))[1:${sql.raw(String(NAMES_SHOWN))}]`
    })
    .from(reaction)
    .where(inArray(target, ids))
    .groupBy(target, reaction.reaction);
}

type ReactionRow = Awaited<ReturnType<typeof loadReactions>>[number];

const summarize = (rows: ReactionRow[], targetId: string, profiles: Map<string, PublicProfile>): ReactionSummary[] =>
  rows
    .filter((row) => row.targetId === targetId)
    .sort((a, b) => REACTION_NAMES.indexOf(a.reaction) - REACTION_NAMES.indexOf(b.reaction))
    .map(({ reaction, count, mine, userIds }) => ({
      reaction,
      count,
      mine,
      names: userIds.flatMap((id) => {
        const profile = profiles.get(id);
        return profile ? [profile.minecraft?.username ?? profile.name] : [];
      })
    }));

export async function getReactions(target: { postId: string } | { commentId: string }, viewer: Viewer) {
  const [column, id] = "postId" in target ? [reaction.postId, target.postId] : [reaction.commentId, target.commentId];
  const rows = await loadReactions(column, [id], viewer);
  return summarize(rows, id, await getPublicProfiles(rows.flatMap((row) => row.userIds)));
}

/** Oldest first: the comments this viewer can see, and the hidden ones above them so replies keep their place. */
const loadVotes = (postId: string, viewer: Viewer) =>
  db.execute<VotedComment & Record<string, unknown>>(sql`
    with recursive tree as (
      select id, parent_id, created_at from comment
      where post_id = ${postId}
        and (status = 'approved' or (user_id = ${viewer?.id ?? null} and status in ('pending', 'denied')))
      union
      select above.id, above.parent_id, above.created_at from comment above join tree on above.id = tree.parent_id
    ), voters as (
      select reaction.comment_id, bool_or(reaction.reaction = 'thumbs_down') as down
      from reaction join comment on comment.id = reaction.comment_id
      where comment.post_id = ${postId} and comment.status = 'approved'
        and reaction.user_id is distinct from comment.user_id
      group by reaction.comment_id, reaction.user_id
    ), votes as (
      select comment_id, count(*) filter (where not down)::int as ups, count(*) filter (where down)::int as downs
      from voters group by comment_id
    )
    select tree.id, tree.parent_id as "parentId", coalesce(votes.ups, 0) as ups, coalesce(votes.downs, 0) as downs
    from tree left join votes on votes.comment_id = tree.id
    order by tree.created_at, tree.id`);

export const locateComment = async (row: { id: string; postId: string }, sort: CommentSort, viewer: Viewer) =>
  findComment(await loadVotes(row.postId, viewer), row.id, sort);

export async function listComments(postId: string, view: CommentsView, viewer: Viewer) {
  const [votes, total] = await Promise.all([
    loadVotes(postId, viewer),
    db.$count(comment, and(eq(comment.postId, postId), eq(comment.status, "approved")))
  ]);
  const { page, pages, threads } = arrangeComments(votes, view);

  const ids = threads.flatMap(({ id, replies }) => [id, ...replies.map((row) => row.id)]);
  const rows = ids.length ? await db.select().from(comment).where(inArray(comment.id, ids)) : [];
  const reactions = await loadReactions(
    reaction.commentId,
    rows.filter((row) => row.status === "approved").map(({ id }) => id),
    viewer
  );
  const authorIds = [...new Set(rows.map((row) => row.userId).filter((id) => id !== null))];
  const [profiles, authors] = await Promise.all([
    getPublicProfiles([...authorIds, ...reactions.flatMap((row) => row.userIds)]),
    authorIds.length ? db.select({ id: user.id, role: user.role }).from(user).where(inArray(user.id, authorIds)) : []
  ]);

  const toView = (row: typeof comment.$inferSelect): CommentView => {
    const mine = !!viewer && row.userId === viewer.id;
    if (row.status !== "approved" && (!mine || row.status === "deleted")) {
      return {
        id: row.id,
        status: "unavailable",
        text: "",
        reviewNote: null,
        createdAt: row.createdAt,
        edited: false,
        author: null,
        byStaff: false,
        mine: false,
        canRemove: false,
        reactions: []
      };
    }
    const author = authors.find(({ id }) => id === row.userId);
    return {
      id: row.id,
      status: row.status,
      text: row.text,
      reviewNote: row.status === "denied" ? row.reviewNote : null,
      createdAt: row.createdAt,
      edited: !!row.editedAt,
      author: (row.userId && profiles.get(row.userId)) || null,
      byStaff: roleRank(author?.role) > 0,
      mine,
      canRemove: !!viewer && !!author && !reviewBlockReason(viewer, author, "comment"),
      reactions: summarize(reactions, row.id, profiles)
    };
  };

  const views = new Map(rows.map((row) => [row.id, toView(row)]));
  const authorOf = (id: string) => {
    const author = views.get(id)?.author;
    return author ? (author.minecraft?.username ?? author.name) : null;
  };
  return {
    total,
    page,
    pages,
    // A comment deleted between the two queries is left out.
    comments: threads.flatMap(({ replies, ...thread }) => {
      const view = views.get(thread.id);
      if (!view) return [];
      return {
        ...view,
        ...thread,
        replies: replies.flatMap((placed) => {
          const reply = views.get(placed.id);
          return reply ? { ...reply, ...placed, replyTo: authorOf(placed.parentId) } : [];
        })
      };
    })
  };
}

/** Publishes a held comment when the AI check is clean. Anything else, including a failed check, waits for staff. */
export async function publishIfClean(row: typeof comment.$inferSelect): Promise<CommentStatus> {
  const scores = await checkComment(row);
  if (!scores || flaggedRules(scores).length) return "pending";
  const [published] = await db
    .update(comment)
    .set({ status: "approved" })
    .where(and(eq(comment.id, row.id), eq(comment.status, "pending"), eq(comment.text, row.text)))
    .returning({ id: comment.id });
  return published ? "approved" : "pending";
}

/** Deletes the matching comments with their checks. Comments others replied to only lose their text and author. */
export async function deleteComments(tx: Transaction, where: SQL | undefined) {
  const rows = await tx.select({ id: comment.id, parentId: comment.parentId }).from(comment).where(where).for("update");
  if (!rows.length) return 0;
  const ids = rows.map(({ id }) => id);
  await tx
    .delete(moderationCheck)
    .where(and(eq(moderationCheck.contentType, "comment"), inArray(moderationCheck.contentId, ids)));
  const answered = await tx
    .selectDistinct({ id: comment.parentId })
    .from(comment)
    .where(and(isNotNull(comment.parentId), inArray(comment.parentId, ids), notInArray(comment.id, ids)));
  const parentOf = new Map(rows.map((row) => [row.id, row.parentId]));
  const kept = new Set<string>();
  // Everything above a kept comment has to stay too, or deleting it would take the replies along.
  for (let { id } of answered) {
    for (; id && parentOf.has(id) && !kept.has(id); id = parentOf.get(id) ?? null) kept.add(id);
  }
  const keep = [...kept];
  if (keep.length) {
    await tx.delete(reaction).where(inArray(reaction.commentId, keep));
    await tx
      .update(comment)
      .set({
        status: "deleted",
        text: "",
        userId: null,
        reviewNote: null,
        reviewedBy: null,
        reviewedAt: null,
        editedAt: null
      })
      .where(inArray(comment.id, keep));
  }
  await tx.delete(comment).where(and(inArray(comment.id, ids), ne(comment.status, "deleted")));
  return rows.length;
}
