import { readFile } from "node:fs/promises";
import { dev } from "$app/env";
import { DefaultCard, LeaderboardsCard } from "$src/lib/components/cards";
import ErrorCard from "$src/lib/components/cards/default/ErrorCard.svelte";
import { parseSettingsFromParams } from "$src/lib/components/cards/default/schema";
import { leaderboardsCardSchema } from "$src/lib/components/cards/leaderboards/schema";
import {
  getCombinedProfileStats,
  getProfileNetworth,
  getPlayerLeaderboardRanks,
  getProfileStats,
  getSelectedProfileStats,
  listLeaderboards
} from "$src/lib/shared/api/skycrypt-api.remote";
import { log } from "evlog";
import { render } from "svelte/server";
import { Renderer, type ImageSource } from "takumi-js/node";
import { ImageResponse, type ImageResponseOptions } from "takumi-js/response";
import { createSemaphore } from "#lib/server/semaphore";
import type { RequestHandler } from "./$types";
import appStyles from "$routes/layout.css?inline";

const renderer = new Renderer({ cache: { maxBytes: 64 * 1024 * 1024 } });
const cardOptions = {
  width: 1500,
  height: 340,
  quality: 80,
  format: "webp",
  css: appStyles,
  emoji: "twemoji",
  renderer,
  onError: () => {}
} satisfies ImageResponseOptions;

let imagesPromise: Promise<ImageSource[]> | undefined;

const cardSlots = createSemaphore({ limit: 16, maxQueue: 64, timeoutMs: 10_000 });

export const GET: RequestHandler = async (event) => {
  try {
    await cardSlots.acquire(event.request.signal);
  } catch {
    return new Response("Too many card renders, try again shortly", { status: 503, headers: { "retry-after": "5" } });
  }
  try {
    return await renderCard(event);
  } finally {
    cardSlots.release();
  }
};

async function renderCard({ params, request, url, locals }: Parameters<RequestHandler>[0]) {
  const start = performance.now();
  const { ign, profile } = params;
  const preset = url.searchParams.get("preset") === "leaderboards" ? "leaderboards" : "default";

  const images = await (imagesPromise ??= loadImages().catch((error) => {
    imagesPromise = undefined;
    throw error;
  }));

  const isSameOrigin = request.headers.get("sec-fetch-site") === "same-origin";
  let cacheControl = "public, max-age=86400, immutable";
  if (dev) {
    cacheControl = "no-cache, no-store, must-revalidate";
  } else if (isSameOrigin) {
    cacheControl = "private, max-age=300";
  }

  try {
    const fetchStart = performance.now();
    const fetchPlayerImage = (uuid: string) =>
      fetchAssetBuffer(`https://nmsr.nickac.dev/fullbody/${uuid}?no=shadow`, request.signal);
    let playerImage: ArrayBuffer;
    let rendered: { head: string; body: string };
    let componentRenderStart: number;
    let fetchDuration: number;
    if (preset === "leaderboards") {
      const { playerImage: image, ...cardData } = await fetchLeaderboardsCardData(ign, profile, fetchPlayerImage);
      fetchDuration = performance.now() - fetchStart;
      componentRenderStart = performance.now();
      playerImage = image;
      const settings = parseSettingsFromParams(url.searchParams, leaderboardsCardSchema);
      rendered = render(LeaderboardsCard, { props: { ...cardData, settings } });
    } else {
      const { playerImage: image, ...cardData } = profile
        ? await fetchProfileCardData(ign, profile, fetchPlayerImage)
        : await fetchSelectedProfileCardData(ign, fetchPlayerImage);
      fetchDuration = performance.now() - fetchStart;
      componentRenderStart = performance.now();
      playerImage = image;
      rendered = render(DefaultCard, { props: { ...cardData, settings: parseSettingsFromParams(url.searchParams) } });
    }
    const html = `${rendered.head}${rendered.body}`;
    const componentRenderDuration = performance.now() - componentRenderStart;

    const renderStart = performance.now();
    const imageResponse = new ImageResponse(html, {
      ...cardOptions,
      headers: {
        "cache-control": cacheControl
      },
      signal: request.signal,
      images: { sources: [...images, { src: "player", data: playerImage, cache: "none" }] }
    });

    await imageResponse.ready;
    const renderDuration = performance.now() - renderStart;

    const totalDuration = performance.now() - start;
    locals.log.set({
      card: {
        totalMs: Math.round(totalDuration),
        fetchMs: Math.round(fetchDuration),
        componentMs: Math.round(componentRenderDuration),
        rasterizeMs: Math.round(renderDuration),
        cache: renderer.cacheStats()
      }
    });

    return imageResponse;
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    log.error({
      action: "card.generate_failed",
      ign,
      profile,
      error
    });

    try {
      const { head, body } = render(ErrorCard);

      const errorResponse = new ImageResponse(`${head}${body}`, {
        ...cardOptions,
        headers: {
          "cache-control": "no-cache, no-store, must-revalidate"
        },
        images: { sources: images }
      });

      await errorResponse.ready;
      return errorResponse;
    } catch (err) {
      log.error({ action: "card.error_card_failed", ign, profile, error: err });
      return new Response("Internal Server Error", { status: 500 });
    }
  }
}

type PlayerImageFetcher = (uuid: string) => Promise<ArrayBuffer>;

/** Waits for every call even when one fails, so a card keeps its slot while the backend still works on it. */
async function fetchAll<const T extends readonly unknown[]>(calls: T) {
  await Promise.allSettled(calls);
  return Promise.all(calls);
}

async function fetchProfileCardData(ign: string, profileId: string, fetchPlayerImage: PlayerImageFetcher) {
  const profilePromise = Promise.resolve(getProfileStats({ uuid: ign, profileId }));
  const [profile, networth, { dungeons }, playerImage] = await fetchAll([
    profilePromise,
    getProfileNetworth({ uuid: ign, profileId }),
    getCombinedProfileStats({ uuid: ign, profileId }),
    profilePromise.then((profile) => fetchPlayerImage(profile.uuid ?? ign))
  ]);

  return { profile, networth, dungeons, playerImage };
}

async function fetchLeaderboardsCardData(
  ign: string,
  profileId: string | undefined,
  fetchPlayerImage: PlayerImageFetcher
) {
  const profile = profileId
    ? await getProfileStats({ uuid: ign, profileId })
    : await getSelectedProfileStats({ uuid: ign });
  const uuid = profile.uuid ?? ign;
  const [ranks, list, playerImage] = await fetchAll([
    getPlayerLeaderboardRanks({ player: uuid }),
    listLeaderboards(),
    fetchPlayerImage(uuid)
  ]);

  return {
    profile,
    ranks: ranks.profiles?.find((p) => p.profile_id === profile.profile_id)?.ranks ?? [],
    categories: list.categories ?? [],
    playerImage
  };
}

async function fetchSelectedProfileCardData(ign: string, fetchPlayerImage: PlayerImageFetcher) {
  const profile = await getSelectedProfileStats({ uuid: ign });
  const profileId = profile.profile_id;
  const uuid = profile.uuid ?? ign;

  if (!profileId) throw new Error("Selected profile is missing a profile ID");

  const [networth, { dungeons }, playerImage] = await fetchAll([
    getProfileNetworth({ uuid, profileId }),
    getCombinedProfileStats({ uuid, profileId }),
    fetchPlayerImage(uuid)
  ]);

  return { profile, networth, dungeons, playerImage };
}

async function fetchAssetBuffer(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  const res = await fetch(url, { signal });
  // Unread bodies keep their socket until garbage collection, so cancel them before throwing.
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`[Asset Fetch Failed] ${url} returned HTTP ${res.status}: ${res.statusText}`);
  }

  const contentLength = res.headers.get("content-length");
  if (contentLength && Number(contentLength) > 8 * 1024 * 1024) {
    await res.body?.cancel();
    throw new Error(`[Asset Fetch Too Large] ${url} exceeded the 8 MiB limit.`);
  }

  const buffer = await res.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error(`[Asset Fetch Empty] ${url} returned an empty buffer.`);
  }
  if (buffer.byteLength > 8 * 1024 * 1024) {
    throw new Error(`[Asset Fetch Too Large] ${url} exceeded the 8 MiB limit.`);
  }

  const header = new Uint8Array(buffer.slice(0, 4));

  // Detect HTML error pages (e.g. '<!DO' or '<htm') returned with 200 OK
  if (header[0] === 0x3c) {
    const textPreview = new TextDecoder().decode(buffer.slice(0, 150));
    throw new Error(`[Corrupt Asset] ${url} returned HTML instead of raw binary: ${textPreview}`);
  }

  return buffer;
}

async function loadImages(): Promise<ImageSource[]> {
  const [montserrat, minecraft, logo, background] = await Promise.all([
    readFile("static/fonts/montserrat/montserrat-normal.woff2"),
    readFile("static/fonts/minecraft/MinecraftSevenv2-Regular.woff2"),
    readFile("static/favicon.png"),
    readFile("static/img/bg.webp")
  ]);

  await renderer.registerFont({ name: "Montserrat", data: montserrat });
  await renderer.registerFont({ name: "Minecraft", data: minecraft });

  return [
    { src: "skycrypt-logo", data: logo },
    { src: "skycrypt-background", data: background }
  ];
}
