import { expect, it, vi } from "vitest";
import { getComments } from "#lib/shared/comments.remote";
import { CommentThread } from "./thread.svelte";

vi.mock("#lib/shared/comments.remote", () => {
  const comments = [
    {
      id: "root",
      replies: [
        { id: "answer", parentId: "root" },
        { id: "sibling", parentId: "root" }
      ]
    },
    { id: "other", replies: [] }
  ];
  return { getComments: vi.fn(() => ({ current: { comments } })) };
});

it("opens only what is above a new comment", async () => {
  const thread = new CommentThread("post");
  for (const id of ["root", "answer", "sibling", "other"]) thread.hidden.add(id);
  thread.toggleReplies({ id: "other", folded: true });
  thread.toggleReplies({ id: "sibling", folded: true });

  await thread.showComment("new", { sort: "best", page: 1, moreReplies: {}, expanded: ["answer"] }, "answer");

  expect([...thread.hidden]).toEqual(["sibling", "other"]);
  void thread.list;
  // The place of the new comment is counted with the rest of its own thread folded.
  expect(vi.mocked(getComments).mock.lastCall?.[0].expanded).toEqual(["other", "answer"]);
});
