import { query } from "$app/server";
import { listActiveBanners, listLatestPosts, listPublishedPosts } from "#lib/server/newsroom";
import { cached } from "#lib/server/newsroom-cache";

/** The newest published posts for the homepage, featured first. */
export const listPosts = query(() => listPublishedPosts({ page: 1, limit: 3 }));

export const listLatestPostsForNotifications = query(() => cached("posts", () => listLatestPosts(5)));

export const getActiveBanners = query(() => cached("banners", listActiveBanners));
