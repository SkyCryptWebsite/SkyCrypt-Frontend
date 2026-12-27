import { getRequestEvent, query } from "$app/server";
import { watch } from "#lib/server/live";
import { listActiveBanners, listLatestPosts, listPublishedPosts } from "#lib/server/newsroom";

/** The newest published posts for the homepage, featured first. */
export const listPosts = query(() => listPublishedPosts({ page: 1, limit: 3 }));

/** The latest published posts for the unread toast; updates while the page is open. */
export const listLatestPostsForNotifications = query.live(() =>
  watch("posts", () => listLatestPosts(5), "", getRequestEvent().request.signal)
);

/** Site-wide banners; updates while the page is open. */
export const getActiveBanners = query.live(() =>
  watch("banners", listActiveBanners, "", getRequestEvent().request.signal)
);
