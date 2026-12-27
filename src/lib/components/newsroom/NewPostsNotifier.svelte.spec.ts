import type { Post } from "$types";
import { Toaster } from "svelte-sonner";
import { beforeEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import NewPostsNotifier from "./NewPostsNotifier.svelte";

const markAllSeen = vi.hoisted(() => vi.fn());
vi.mock("$ctx", () => ({
  getNewsroomNotifications: () => ({ getUnseenPosts: (posts: Post[]) => posts, markAllSeen })
}));

const posts = [{ id: "1", title: "New post", slug: "new-post", type: "news", heroImage: null } as Post];
const title = page.getByText("New post");

beforeEach(() => {
  markAllSeen.mockClear();
  render(Toaster, { position: "bottom-center", offset: { bottom: 200 }, mobileOffset: { bottom: 200 } });
});

it("doesn’t show a post again after its toast is swiped away", async () => {
  render(NewPostsNotifier, { posts });
  await expect.element(title).toBeVisible();

  await userEvent.dragAndDrop(title, document.documentElement, {
    targetPosition: { x: innerWidth / 2, y: innerHeight - 5 }
  });

  await expect.element(title).not.toBeInTheDocument();
  expect(markAllSeen).toHaveBeenCalledWith(posts);
});

it("still shows the post later when the page removes the toast", async () => {
  const notifier = await render(NewPostsNotifier, { posts });
  await expect.element(title).toBeVisible();

  await notifier.unmount();

  await expect.element(title).not.toBeInTheDocument();
  expect(markAllSeen).not.toHaveBeenCalled();
});
