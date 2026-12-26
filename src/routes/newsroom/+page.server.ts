import { POST_TYPES } from "$types";
import { error, isHttpError } from "@sveltejs/kit";
import { listPublishedPosts } from "#lib/server/newsroom";
import { parsePage } from "#lib/shared/leaderboards";
import type { PageServerLoad } from "./$types";

const POSTS_PER_PAGE = 12;

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ "cache-control": "public, s-maxage=60, stale-while-revalidate=600" });

  const page = parsePage(url.searchParams.get("page"));
  const type = POST_TYPES.find((known) => known === url.searchParams.get("type"));

  try {
    const result = await listPublishedPosts({ page, limit: POSTS_PER_PAGE, type });
    if (result.totalPages > 0 && page > result.totalPages) error(404, "Page not found");
    return { ...result, type };
  } catch (e) {
    if (isHttpError(e)) throw e;
    locals.log.error(e instanceof Error ? e : String(e));
    error(503, "Newsroom is temporarily unavailable");
  }
};
