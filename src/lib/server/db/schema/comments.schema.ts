import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, unique, type AnyPgColumn } from "drizzle-orm/pg-core";
import type { CommentStatus, Reaction } from "#lib/shared/comments";
import { user } from "./auth.schema";
import { post } from "./content.schema";

/** A deleted comment with replies stays as "deleted", without its text and author, so the replies keep their place. */
export const comment = pgTable(
  "comment",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    parentId: text("parent_id").references((): AnyPgColumn => comment.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    status: text("status").$type<CommentStatus>().default("pending").notNull(),
    // Shown to the author.
    reviewNote: text("review_note"),
    // `null` when the AI check published it.
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at"),
    editedAt: timestamp("edited_at"),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [
    index("comment_postId_createdAt_idx").on(table.postId, table.createdAt),
    index("comment_parentId_idx").on(table.parentId),
    index("comment_userId_idx").on(table.userId),
    index("comment_status_idx").on(table.status)
  ]
);

/** On a post or a comment, never both. New kinds of content add a column, so deletes keep cascading. */
export const reaction = pgTable(
  "reaction",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    postId: text("post_id").references(() => post.id, { onDelete: "cascade" }),
    commentId: text("comment_id").references(() => comment.id, { onDelete: "cascade" }),
    reaction: text("reaction").$type<Reaction>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [
    unique("reaction_once").on(table.userId, table.postId, table.commentId, table.reaction).nullsNotDistinct(),
    check("reaction_one_target", sql`num_nonnulls(${table.postId}, ${table.commentId}) = 1`),
    index("reaction_postId_idx").on(table.postId),
    index("reaction_commentId_idx").on(table.commentId)
  ]
);
