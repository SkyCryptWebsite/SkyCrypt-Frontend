import { redirect } from "@sveltejs/kit";
import { isBrowserVisit } from "#lib/server/visitor";
import { getProfileEmbed, getSelectedProfileEmbed } from "#lib/shared/api/skycrypt-api.remote";
import type { PageServerLoad } from "./$types";

export const load = (async ({ params, isDataRequest, request }) => {
  const { ign: paramPlayer, profile: paramProfile = null } = params;
  // Crawlers still follow old links that put a missing profile in the URL as "null".
  if (paramProfile?.toLowerCase() === "null") redirect(301, `/stats/${encodeURIComponent(paramPlayer)}`);
  // Only crawlers and link previews read the social tags in the server-rendered head. A visitor's page must not wait
  // for them; its title and icon come with the stats.
  if (isDataRequest || isBrowserVisit(request.headers)) return { embed: null };

  const embed = await (paramProfile
    ? getProfileEmbed({ uuid: paramPlayer, profileId: paramProfile })
    : getSelectedProfileEmbed({ uuid: paramPlayer }));
  return { embed };
}) satisfies PageServerLoad;
