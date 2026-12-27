import { describe, expect, it } from "vitest";
import { arrangeComments, findComment, score, type VotedComment } from "./comment-order";

const row = (id: string, parentId: string | null = null, ups = 0, downs = 0): VotedComment => ({
  id,
  parentId,
  ups,
  downs
});
const start = { sort: "best" as const, page: 1, moreReplies: {}, expanded: [] as string[] };
const ids = (items: { id: string }[]) => items.map(({ id }) => id);

describe("score", () => {
  it("prefers many good votes over a few, and new comments over disliked ones", () => {
    const order = [
      { ups: 40, downs: 5 },
      { ups: 1, downs: 0 },
      { ups: 0, downs: 0 },
      { ups: 1, downs: 1 },
      { ups: 0, downs: 3 }
    ].map(score);
    expect(order).toEqual(order.toSorted((a, b) => b - a));
    expect(new Set(order).size).toBe(order.length);
  });
});

describe("arrangeComments", () => {
  it("sorts by votes, then shows new comments first and replies in the order they were written", () => {
    const { threads } = arrangeComments(
      [row("old"), row("new"), row("liked", null, 3), row("a", "old"), row("b", "old"), row("c", "old", 2)],
      start
    );
    expect(ids(threads)).toEqual(["liked", "new", "old"]);
    expect(ids(threads[2].replies)).toEqual(["c", "a", "b"]);
  });

  it("can show the newest or oldest first, in replies too", () => {
    const comments = [row("a"), row("b", null, 9), row("c"), row("b1", "b"), row("b2", "b", 9), row("b3", "b")];
    const order = (sort: "newest" | "oldest") =>
      arrangeComments(comments, { ...start, sort }).threads.flatMap(({ id, replies }) => [id, ...ids(replies)]);
    expect(order("newest")).toEqual(["c", "b", "b3", "b2", "b1", "a"]);
    expect(order("oldest")).toEqual(["a", "b", "b1", "b2", "b3", "c"]);
  });

  it("keeps replies below what they answer, with their depth and count", () => {
    const { threads } = arrangeComments(
      [row("root"), row("a", "root"), row("b", "root"), row("a1", "a"), row("a2", "a1"), row("b1", "b")],
      start
    );
    expect(threads[0].replyCount).toBe(5);
    expect(threads[0].replies.map(({ id, depth, replyCount }) => [id, depth, replyCount])).toEqual([
      ["a", 1, 2],
      ["a1", 2, 1],
      ["a2", 3, 0],
      ["b", 1, 1],
      ["b1", 2, 0]
    ]);
    expect(threads[0].replies[2].path).toEqual(["root", "a", "a1"]);
  });

  it("folds the replies to disliked comments until someone opens them", () => {
    const comments = [row("bad", null, 1, 6), row("a", "bad"), row("b", "a"), row("lonely", null, 0, 9)];
    const bad = (expanded: string[]) =>
      arrangeComments(comments, { ...start, expanded }).threads.find(({ id }) => id === "bad")!;
    expect(bad([])).toMatchObject({ folded: true, replyCount: 2, replies: [] });
    expect(bad(["bad"]).folded).toBe(false);
    expect(ids(bad(["bad"]).replies)).toEqual(["a", "b"]);
    expect(arrangeComments(comments, start).threads.find(({ id }) => id === "lonely")!.folded).toBe(false);
  });

  it("splits comments into pages and shows more replies on request", () => {
    const comments = [
      ...Array.from({ length: 45 }, (_, index) => row(`c${index}`)),
      ...Array.from({ length: 63 }, (_, index) => row(`r${index}`, "c44"))
    ];
    const seen = [1, 2, 3].flatMap((page) => ids(arrangeComments(comments, { ...start, page }).threads));
    expect(new Set(seen).size).toBe(45);
    const shown = [0, 1, 2].map((more) => {
      const [{ replies, repliesLeft }] = arrangeComments(comments, { ...start, moreReplies: { c44: more } }).threads;
      return [replies.length, repliesLeft, replies.at(-1)!.id];
    });
    expect(shown).toEqual([
      [10, 53, "r9"],
      [60, 3, "r59"],
      [63, 0, "r62"]
    ]);
    expect(arrangeComments(comments, { ...start, page: 99 })).toMatchObject({ page: 3, pages: 3 });
  });

  it("handles very deep threads", () => {
    const comments = Array.from({ length: 20_000 }, (_, index) => row(`${index}`, index ? `${index - 1}` : null));
    expect(arrangeComments(comments, start).threads[0].replyCount).toBe(19_999);
  });
});

describe("findComment", () => {
  it("leads to the page a comment is on, also inside folded replies", () => {
    const comments = [
      row("bad", null, 0, 8),
      ...Array.from({ length: 30 }, (_, index) => row(`c${index}`)),
      ...Array.from({ length: 14 }, (_, index) => row(`r${index}`, "bad")),
      row("deep", "r13")
    ];
    for (const sort of ["best", "newest", "oldest"] as const) {
      for (const id of ["deep", "c0", "c29", "r2"]) {
        const { threads } = arrangeComments(comments, findComment(comments, id, sort)!);
        expect(threads.flatMap((thread) => [thread.id, ...ids(thread.replies)])).toContain(id);
      }
    }
    expect(findComment(comments, "gone", "best")).toBeNull();
  });
});
