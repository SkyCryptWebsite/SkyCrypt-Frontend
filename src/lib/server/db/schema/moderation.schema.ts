import { index, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { ModeratedContent } from "#lib/server/moderation-policies";
import type { ModerationScores } from "#lib/shared/moderation";
import { user } from "./auth.schema";

/** The latest AI check of anything users submit. Content types share it, so deleting content must delete its check. */
export const moderationCheck = pgTable(
  "moderation_check",
  {
    contentType: text("content_type").$type<ModeratedContent>().notNull(),
    contentId: text("content_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    model: text("model").notNull(),
    // Every score, not only the flags, so the threshold can change later.
    scores: jsonb("scores").$type<ModerationScores>().notNull(),
    checkedAt: timestamp("checked_at").defaultNow().notNull()
  },
  (table) => [
    primaryKey({ columns: [table.contentType, table.contentId] }),
    index("moderation_check_userId_idx").on(table.userId)
  ]
);
