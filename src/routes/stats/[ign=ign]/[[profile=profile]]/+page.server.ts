import { redirect } from "@sveltejs/kit";
import { getProfileEmbed, getSavedProfileStats, getSelectedProfileEmbed } from "#lib/shared/api/skycrypt-api.remote";
import type { PageServerLoad } from "./$types";

export const load = (async ({ params, isDataRequest }) => {
  const { ign: paramPlayer, profile: paramProfile = null } = params;
  // Crawlers still follow old links that put a missing profile in the URL as "null".
  if (paramProfile?.toLowerCase() === "null") redirect(301, `/stats/${encodeURIComponent(paramPlayer)}`);
  const embed = Promise.resolve(
    paramProfile
      ? getProfileEmbed({ uuid: paramPlayer, profileId: paramProfile })
      : getSelectedProfileEmbed({ uuid: paramPlayer })
  );

  // Crawlers and Discord only read the server-rendered head, so await it there. Client-side navigations stream it
  // instead of waiting on the embed before the page can start loading.
  if (!isDataRequest) {
    // The page reads this same query and shows its error.
    const statsLoaded = getSavedProfileStats({ uuid: paramPlayer, profileId: paramProfile ?? undefined }).then(
      () => true,
      () => false
    );
    // Once a failed page is sent, its log takes no more fields, so a second error would be lost.
    await Promise.allSettled([embed, statsLoaded]);
    return { embed: await embed, statsLoaded: await statsLoaded };
  }
  // A streamed rejection reaches the browser as an unhandled rejection when nothing awaits it (a hover preload) or an
  // {#await} without a catch rethrows it. The page reports load errors from its own stats boundary.
  return { embed: embed.catch(() => null), statsLoaded: false };
}) satisfies PageServerLoad;
