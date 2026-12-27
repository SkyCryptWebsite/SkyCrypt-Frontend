import { POST_TYPES } from "$types";
import { error } from "@sveltejs/kit";
import { listPublishedPosts } from "#lib/server/newsroom";
import { parsePage } from "#lib/shared/leaderboards";
import type { PageServerLoad } from "./$types";

const POSTS_PER_PAGE = 12;

export const load: PageServerLoad = async ({ url, setHeaders }) => {
  const page = parsePage(url.searchParams.get("page"));
  const type = POST_TYPES.find((known) => known === url.searchParams.get("type"));

  const result = await listPublishedPosts({ page, limit: POSTS_PER_PAGE, type });
  // After the query, or nginx would keep an error page for everyone.
  setHeaders({ "cache-control": "public, s-maxage=60, stale-while-revalidate=600" });
  if (result.totalPages > 0 && page > result.totalPages) error(404, "Page not found");
  return { ...result, type };
};
