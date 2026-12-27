import { redirect } from "@sveltejs/kit";
import { getProfileEmbed, getSavedProfileStats, getSelectedProfileEmbed } from "#lib/shared/api/skycrypt-api.remote";
import type { PageServerLoad } from "./$types";

const EMBED_WAIT_MS = 1000;
const LATE = Symbol("late");

/** Whether a person asked for the page. Link previews and search engines need the embed in the HTML. */
function isVisitor({ headers }: Request) {
  return (
    headers.get("sec-fetch-dest") === "document" &&
    headers.get("x-verified-bot") !== "true" &&
    // iMessage loads previews in Safari, with facebookexternalhit and Twitterbot in its user agent.
    !/bot|crawl|spider|preview|externalhit/i.test(headers.get("user-agent") ?? "")
  );
}

export const load = (async ({ params, isDataRequest, request, setHeaders }) => {
  const { ign: paramPlayer, profile: paramProfile = null } = params;
  // Crawlers still follow old links that put a missing profile in the URL as "null".
  if (paramProfile?.toLowerCase() === "null") redirect(301, `/stats/${encodeURIComponent(paramPlayer)}`);
  const embed = Promise.resolve(
    paramProfile
      ? getProfileEmbed({ uuid: paramPlayer, profileId: paramProfile })
      : getSelectedProfileEmbed({ uuid: paramPlayer })
  );

  // Crawlers and Discord only read the server-rendered head, so await it there. Client-side navigations stream it
  // instead of waiting on the embed before the page can start loading, and so do visitors once it takes too long.
  if (!isDataRequest) {
    // The page reads this same query and shows its error.
    const statsLoaded = getSavedProfileStats({ uuid: paramPlayer, profileId: paramProfile ?? undefined }).then(
      () => true,
      () => false
    );
    // Once a failed page is sent, its log takes no more fields, so a second error would be lost.
    const embedInTime = isVisitor(request)
      ? Promise.race([embed, new Promise<typeof LATE>((late) => setTimeout(late, EMBED_WAIT_MS, LATE))])
      : embed;
    const [inTime] = await Promise.allSettled([embedInTime, statsLoaded]);
    if ((await statsLoaded) && inTime.status === "fulfilled" && inTime.value === LATE) {
      // nginx would keep this page for link previews too, and hold it back until the embed has arrived.
      setHeaders({ "cache-control": "private, no-store", "x-accel-buffering": "no" });
      return { embed: embed.catch(() => null), statsLoaded: true };
    }
    return { embed: await embed, statsLoaded: await statsLoaded };
  }
  // A streamed rejection reaches the browser as an unhandled rejection when nothing awaits it (a hover preload) or an
  // {#await} without a catch rethrows it. The page reports load errors from its own stats boundary.
  return { embed: embed.catch(() => null), statsLoaded: false };
}) satisfies PageServerLoad;
