import { z } from "zod";

/** In display order. */
export const REACTIONS = {
  thumbs_up: { emoji: "👍", label: "Thumbs up" },
  thumbs_down: { emoji: "👎", label: "Thumbs down" },
  heart: { emoji: "❤️", label: "Heart" },
  party: { emoji: "🎉", label: "Party popper" },
  laugh: { emoji: "😂", label: "Laughing" }
} as const;

export type Reaction = keyof typeof REACTIONS;
export const REACTION_NAMES = Object.keys(REACTIONS) as Reaction[];

/** Choosing one of these takes back the other. */
export const OPPOSITES: Partial<Record<Reaction, Reaction>> = { thumbs_up: "thumbs_down", thumbs_down: "thumbs_up" };

export interface ReactionSummary {
  reaction: Reaction;
  count: number;
  mine: boolean;
  /** The most recent people, for the hover card. */
  names: string[];
}

export type CommentStatus = "pending" | "approved" | "denied" | "deleted";

export const MAX_COMMENT_LENGTH = 1000;
export const COMMENTS_PER_PAGE = 20;
/** Below each comment, until the reader asks for more. */
export const REPLIES_SHOWN = 10;
export const MORE_REPLIES = 50;
/** Deeper replies stay at this level, so they keep enough width on phones. */
export const MAX_INDENT = 4;
/** Replies start folded below a comment this many more people disliked than liked, like on Reddit. */
export const FOLD_SCORE = -5;

/** In display order. */
export const COMMENT_SORTS = { best: "Best", newest: "Newest", oldest: "Oldest" } as const;
export type CommentSort = keyof typeof COMMENT_SORTS;
export const commentSort = z.enum(Object.keys(COMMENT_SORTS) as CommentSort[]);

/** Which part of a post's comments to show. */
export const commentsView = z.object({
  sort: commentSort,
  page: z.int().min(1),
  /** How often the reader asked for more replies, by the comment they are under. */
  moreReplies: z.record(z.string(), z.int().min(1)).refine((more) => Object.keys(more).length <= COMMENTS_PER_PAGE),
  /** Comments whose folded replies the reader opened. */
  expanded: z.array(z.string()).max(1000)
});
export type CommentsView = z.infer<typeof commentsView>;

export const commentText = z
  .string()
  // Invisible and text-direction characters can hide words from the AI check and from readers.
  .transform((text) =>
    text
      .normalize("NFC")
      .replace(/[\u00AD\u200B\u200E\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g, "")
      .replace(/\r\n?/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  )
  .pipe(
    z
      .string()
      .min(1, "Write a comment first.")
      // Stops here, because looking for links in a very long text blocks the server.
      .max(MAX_COMMENT_LENGTH, { error: "Keep it under 1,000 characters.", abort: true })
      .refine((text) => !hasLink(text), {
        error: "Links and email addresses aren’t allowed. If yours isn’t one, add a space after the dot."
      })
  );

const SITE_ENDINGS =
  "app|cc|co|com|de|dev|fr|fun|gay|gg|info|io|link|live|lol|ly|me|moe|net|nl|online|org|pro|ru|shop|site|space|store|to|top|tv|uk|us|vip|wtf|xyz";
const LINK = new RegExp(
  String.raw`https?:|www\.|\S@\S+\.\w|(?<![\w.])[\w-]+(?:\.[\w-]+)*\.(?:${SITE_ENDINGS})(?![\w-])|[\w-]\.[a-z]{2,}/\w`,
  "i"
);

/** Also catches links without `https://`, which people can still copy. */
export const hasLink = (text: string) => LINK.test(text);
