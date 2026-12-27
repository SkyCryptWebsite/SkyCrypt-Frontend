import { inEffectRoot } from "$src/test-utils/effect-root.svelte";
import type { Post } from "$types";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, it } from "vitest";
import { NewsroomNotificationsContext } from "./newsroom-notifications.svelte";

const post = (id: string): Post => ({
  id,
  title: `Post ${id}`,
  slug: `post-${id}`,
  excerpt: "",
  type: "news",
  tags: [],
  featured: false,
  heroImage: null,
  seoTitle: "",
  seoDescription: "",
  publishedAt: "2026-01-01T00:00:00.000Z",
  author: null,
  updatedAt: "2026-01-01T00:00:00.000Z"
});

describe("NewsroomNotificationsContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("markPostSeen removes exactly one post from unread state", ({ expect }) => {
    inEffectRoot(() => {
      const notifications = new NewsroomNotificationsContext();
      const posts = [post("1"), post("2")];

      notifications.markPostSeen(posts[0]);
      flushSync();

      expect(notifications.getUnseenPosts(posts).map((item) => item.id)).toEqual(["2"]);
      expect(notifications.seenPostIds).toEqual(["1"]);
    });
  });

  it("de-duplicates seen ids", ({ expect }) => {
    inEffectRoot(() => {
      const notifications = new NewsroomNotificationsContext();
      const item = post("1");

      notifications.markPostSeen(item);
      notifications.markPostSeen(item);
      flushSync();

      expect(notifications.seenPostIds).toEqual(["1"]);
    });
  });

  it("bounds seen ids to 100", ({ expect }) => {
    inEffectRoot(() => {
      const notifications = new NewsroomNotificationsContext();
      const posts = Array.from({ length: 101 }, (_, index) => post(String(index + 1)));

      notifications.markAllSeen(posts);
      flushSync();

      expect(notifications.seenPostIds).toHaveLength(100);
      expect(notifications.seenPostIds[0]).toBe("2");
      expect(notifications.seenPostIds.at(-1)).toBe("101");
    });
  });
});
