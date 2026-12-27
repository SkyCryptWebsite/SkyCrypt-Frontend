import { error } from "@sveltejs/kit";
import { auth } from "#lib/server/auth";
import { getPreviewPost, getPublishedPost } from "#lib/server/newsroom";
import { can } from "#lib/shared/roles";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url, request, setHeaders }) => {
  // Staff open `?preview=1` from the editor to see unpublished changes; everyone else gets the live post.
  if (url.searchParams.get("preview") === "1") {
    setHeaders({ "cache-control": "no-store" });
    const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
    if (!session || !can(session.user.role, { content: ["manage"] })) error(404, "Not found");
    const post = await getPreviewPost(params.slug);
    if (!post) error(404, "Not found");
    return { post, preview: true };
  }

  const post = await getPublishedPost(params.slug);
  // After the query, or nginx would keep an error page for everyone.
  setHeaders({ "cache-control": "public, s-maxage=60, stale-while-revalidate=600" });
  if (!post) error(404, "Not found");
  return { post, preview: false };
};
