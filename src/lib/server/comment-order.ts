import {
  COMMENTS_PER_PAGE,
  FOLD_SCORE,
  MAX_INDENT,
  MORE_REPLIES,
  REPLIES_SHOWN,
  type CommentsView,
  type CommentSort
} from "#lib/shared/comments";

export interface VotedComment {
  id: string;
  parentId: string | null;
  /** People who only left other reactions than a thumbs down. */
  ups: number;
  downs: number;
}

interface PlacedReply {
  id: string;
  parentId: string;
  depth: number;
  /** The comments above it that have their own line, from the top down. */
  path: string[];
  replyCount: number;
  folded: boolean;
}

/**
 * Reddit's "best" order: the lowest share of votes in favor that is 80% certain, so 40 of 45 beats 1 of 1. Everyone
 * starts with one vote in favor, which puts new comments above disliked ones.
 */
export function score({ ups, downs }: Pick<VotedComment, "ups" | "downs">) {
  const z = 1.281551565545;
  const votes = ups + downs + 1;
  const share = (ups + 1) / votes;
  const spread = z * Math.sqrt((share * (1 - share)) / votes + (z * z) / (4 * votes * votes));
  return (share + (z * z) / (2 * votes) - spread) / (1 + (z * z) / votes);
}

const best = (a: VotedComment, b: VotedComment) => score(b) - score(a);

/** Expects the oldest comment first. Equally good comments show the newest first, and replies the oldest first. */
function sortThreads(comments: VotedComment[], sort: CommentSort) {
  const answers = Map.groupBy(comments, (row) => row.parentId);
  const below = (parentId: string | null) => {
    const rows = answers.get(parentId) ?? [];
    if (sort === "oldest") return rows;
    if (sort === "newest") return rows.toReversed();
    return (parentId ? rows : rows.toReversed()).toSorted(best);
  };
  const roots = below(null);

  /** Every reply directly below what it answers. Not recursive, because people decide how deep a thread gets. */
  function flatten(root: VotedComment) {
    const items: (Omit<PlacedReply, "parentId" | "folded"> & VotedComment)[] = [];
    const open = [{ ...root, depth: 0, path: [] as string[], replyCount: 0 }];
    for (let next = open.pop(); next; next = open.pop()) {
      items.push(next);
      const { id, depth, path } = next;
      const replyPath = path.length < MAX_INDENT ? [...path, id] : path;
      for (const row of below(id).toReversed()) {
        open.push({ ...row, depth: depth + 1, path: replyPath, replyCount: 0 });
      }
    }
    const parents: number[] = [];
    const close = (end: number, depth: number) => {
      while (parents.length && items[parents.at(-1)!].depth >= depth) {
        const index = parents.pop()!;
        items[index].replyCount = end - index - 1;
      }
    };
    items.forEach(({ depth }, index) => {
      close(index, depth);
      parents.push(index);
    });
    close(items.length, 0);
    return items;
  }

  /** The thread without what is below a folded comment. */
  function unfolded(root: VotedComment, expanded: Set<string>) {
    let foldedAt = Infinity;
    return flatten(root).flatMap(({ ups, downs, ...item }) => {
      if (item.depth > foldedAt) return [];
      const folded = item.replyCount > 0 && ups - downs <= FOLD_SCORE && !expanded.has(item.id);
      foldedAt = folded ? item.depth : Infinity;
      return { ...item, folded };
    });
  }

  return { roots, unfolded };
}

export function arrangeComments(comments: VotedComment[], view: CommentsView) {
  const { roots, unfolded } = sortThreads(comments, view.sort);
  const expanded = new Set(view.expanded);
  const pages = Math.max(1, Math.ceil(roots.length / COMMENTS_PER_PAGE));
  // Deleted comments can take the last page with them.
  const page = Math.min(view.page, pages);
  const threads = roots.slice((page - 1) * COMMENTS_PER_PAGE, page * COMMENTS_PER_PAGE).map((root) => {
    const [top, ...replies] = unfolded(root, expanded);
    const shown = REPLIES_SHOWN + MORE_REPLIES * (view.moreReplies[root.id] ?? 0);
    return {
      id: root.id,
      replyCount: top.replyCount,
      folded: top.folded,
      repliesLeft: Math.max(0, replies.length - shown),
      replies: replies.slice(0, shown) as PlacedReply[]
    };
  });
  return { page, pages, threads };
}

/** Where to find a comment, with everything above it unfolded. */
export function findComment(comments: VotedComment[], id: string, sort: CommentSort): CommentsView | null {
  const byId = new Map(comments.map((row) => [row.id, row]));
  const expanded: string[] = [];
  let root = byId.get(id);
  while (root?.parentId) {
    root = byId.get(root.parentId);
    if (root && root.ups - root.downs <= FOLD_SCORE) expanded.push(root.id);
  }
  if (!root) return null;
  const { roots, unfolded } = sortThreads(comments, sort);
  const page = Math.floor(roots.indexOf(root) / COMMENTS_PER_PAGE) + 1;
  // The comment itself is at 0, so this is how many replies have to show.
  const position = unfolded(root, new Set(expanded)).findIndex((item) => item.id === id);
  const more = Math.ceil((position - REPLIES_SHOWN) / MORE_REPLIES);
  return {
    sort,
    page,
    moreReplies: more > 0 ? { [root.id]: more } : {},
    expanded
  };
}
