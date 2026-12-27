import { toast } from "svelte-sonner";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Comments from "./Comments.svelte";
import { CommentThread } from "./thread.svelte";

vi.mock("#lib/shared/comments.remote", () => {
  const row = (id: string) => ({
    id,
    status: "approved",
    text: `Text of ${id}`,
    createdAt: new Date(),
    author: { name: "Alice" },
    mine: true,
    reactions: [],
    replyCount: 0
  });
  const reply = { ...row("reply"), parentId: "root", depth: 1, path: ["root"], replyTo: "Alice" };
  const comments = [{ ...row("root"), replyCount: 1, replies: [reply] }];
  const list = Promise.resolve({ total: 2, page: 1, pages: 1, signedIn: true, comments });
  return {
    getComments: () => list,
    editComment: () => ({ updates: async () => ({ status: "approved" }) }),
    deleteComment: {}
  };
});

it("offers sorting when only the replies have an order", async () => {
  const screen = await render(Comments, { thread: new CommentThread("post") });
  await expect.element(screen.getByLabelText("Sort comments by")).toBeVisible();
});

it("doesn’t say that an edited comment was posted", async () => {
  const success = vi.spyOn(toast, "success");
  const screen = await render(Comments, { thread: new CommentThread("post") });
  await screen.getByRole("button", { name: "Options for your comment" }).first().click();
  await screen.getByRole("menuitem", { name: "Edit" }).click();
  await screen.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => success.mock.calls[0]?.[0]).toBe("Comment saved.");
});
