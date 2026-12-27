import { getRequestEvent, prerender, query } from "$app/server";
import { APIEndpointName } from "$types";
import { error, isHttpError } from "@sveltejs/kit";
import { log } from "evlog";
import { z } from "zod";
import { SECTION_DATA, type DataSectionName } from "#lib/sections/constants";
import { apiErrorMessage } from "#lib/shared/api/error-message";
import {
  getCombinedProfileStats as getCombinedProfileStatsRequest,
  getGardenStats as getGardenStatsRequest,
  getLeaderboard as getLeaderboardRequest,
  getPlayerLeaderboardRanks as getPlayerLeaderboardRanksRequest,
  getPlayerStats as getPlayerStatsRequest,
  getProfileEmbed as getProfileEmbedRequest,
  getProfileInventory as getProfileInventoryRequest,
  getProfileNetworth as getProfileNetworthRequest,
  getProfileStats as getProfileStatsRequest,
  getSelectedProfileEmbed as getSelectedProfileEmbedRequest,
  getSelectedProfileStats as getSelectedProfileStatsRequest,
  getSourceInfo as getSourceInfoRequest,
  listEnchantments as listEnchantmentsRequest,
  listLeaderboards as listLeaderboardsRequest,
  listResourcePacks as listResourcePacksRequest,
  resolveUsernameByUuid as resolveUsernameByUuidRequest,
  resolveUuidByUsername as resolveUuidByUsernameRequest,
  searchProfileInventory as searchProfileInventoryRequest,
  getStatsConstants as getStatsConstantsRequest,
  type APIError,
  type CombinedOutput,
  type getProfileStatsResponse,
  type getSelectedProfileStatsResponse,
  type SourceInfo
} from "#lib/shared/api/orval-generated";
import {
  GetCombinedProfileStatsParams,
  GetGardenStatsParams,
  GetLeaderboardParams,
  GetLeaderboardQueryParams,
  GetPlayerLeaderboardRanksParams,
  GetPlayerStatsParams,
  GetProfileEmbedParams,
  GetProfileInventoryParams,
  GetProfileNetworthParams,
  GetProfileStatsParams,
  GetSelectedProfileEmbedParams,
  GetSelectedProfileStatsParams,
  ResolveUsernameByUuidParams,
  ResolveUuidByUsernameParams,
  SearchProfileInventoryParams
} from "#lib/shared/api/orval-generated-zod";

/** The body of a response's successful (200) case. */
type ExtractSuccessData<TResponse> = Extract<TResponse, { status: 200 }> extends { data: infer TData } ? TData : never;

function logFailure(section: string, level: "warn" | "error", failure: object) {
  const { isDataRequest, locals } = getRequestEvent();
  const backend = { [section]: failure };
  if (isDataRequest) {
    // The stats page streams its embed, which settles after the request's wide event was sent.
    const { path, requestId } = locals.log.getContext();
    log[level]({ action: "skycrypt_api.fetch_section", path, requestId, backend });
  } else if (level === "error") {
    locals.log.set({ backend });
    locals.log.setLevel("error");
  } else {
    // Not setLevel, which would lower an earlier error.
    locals.log.warn(`${section} failed`, { backend });
  }
}

async function fetchSection<TResponse extends { data: unknown; status: number }>(
  sectionName: APIEndpointName,
  apiFetcher: () => Promise<TResponse>
): Promise<ExtractSuccessData<TResponse>> {
  try {
    const { data, status } = await apiFetcher();
    if (status >= 400) {
      // Errors are RFC 9457 problem details; code (NOT_CACHED, PLAYER_NOT_FOUND, ...) says which.
      const problem = typeof data === "object" && data !== null ? (data as APIError) : undefined;
      logFailure(sectionName, status >= 500 ? "error" : "warn", {
        status,
        code: problem?.code,
        detail: problem?.detail ?? data
      });
      error(status, apiErrorMessage(problem));
    }
    return data as ExtractSuccessData<TResponse>;
  } catch (err) {
    if (isHttpError(err)) throw err;
    logFailure(sectionName, "error", { error: err });
    error(503, apiErrorMessage(undefined));
  }
}

/** The backend sends its saved copy when it can't get new data from Hypixel. `staleSince` is when that was saved. */
function fetchCurrentStats(request: () => Promise<getProfileStatsResponse | getSelectedProfileStatsResponse>) {
  return fetchSection(APIEndpointName.PROFILE, async () => {
    const response = await request();
    if (response.status !== 200) return response;
    return { ...response, data: { ...response.data, staleSince: response.headers.get("X-SkyCrypt-Stale") } };
  });
}

export const getProfileStats = query(GetProfileStatsParams, async ({ uuid, profileId }) => {
  return fetchCurrentStats(() => getProfileStatsRequest(uuid, profileId));
});

export const getSelectedProfileStats = query(GetSelectedProfileStatsParams, async ({ uuid }) => {
  return fetchCurrentStats(() => getSelectedProfileStatsRequest(uuid));
});

/** May return old stats, so the page's HTML doesn't wait for Hypixel */
export const getSavedProfileStats = query(
  GetSelectedProfileStatsParams.extend({ profileId: GetProfileStatsParams.shape.profileId.optional() }),
  async ({ uuid, profileId }) => {
    const options = { headers: { "X-Accept-Stored": "true" } };
    return fetchSection(APIEndpointName.PROFILE, () =>
      profileId ? getProfileStatsRequest(uuid, profileId, options) : getSelectedProfileStatsRequest(uuid, options)
    );
  }
);

export const getCombinedProfileStats = query(GetCombinedProfileStatsParams, async ({ uuid, profileId }) => {
  return fetchSection(APIEndpointName.COMBINED, () => getCombinedProfileStatsRequest(uuid, profileId));
});

export const getProfileSection = query(
  GetCombinedProfileStatsParams.extend({ section: z.enum(Object.keys(SECTION_DATA) as DataSectionName[]) }),
  async ({ uuid, profileId, section }): Promise<CombinedOutput> => {
    const combined = await getCombinedProfileStats({ uuid, profileId });
    return Object.fromEntries(SECTION_DATA[section].map((key) => [key, combined[key]]));
  }
);

export const getPlayerStats = query(GetPlayerStatsParams, async ({ uuid, profileId }) => {
  return fetchSection(APIEndpointName.STATS, () => getPlayerStatsRequest(uuid, profileId));
});

export const getProfileNetworth = query(GetProfileNetworthParams, async ({ uuid, profileId }) => {
  return fetchSection(APIEndpointName.NETWORTH, () => getProfileNetworthRequest(uuid, profileId));
});

export const getProfileInventory = query(GetProfileInventoryParams, async ({ uuid, profileId }) => {
  return (await fetchSection(APIEndpointName.INVENTORY, () => getProfileInventoryRequest(uuid, profileId))) ?? [];
});

export const searchProfileInventory = query(SearchProfileInventoryParams, async ({ uuid, profileId, searchParam }) => {
  return (
    (await fetchSection(APIEndpointName.INVENTORY, () =>
      searchProfileInventoryRequest(uuid, profileId, searchParam)
    )) ?? []
  );
});

export const getGardenStats = query(GetGardenStatsParams, async ({ uuid, profileId }) => {
  return fetchSection(APIEndpointName.GARDEN, async () => {
    const response = await getGardenStatsRequest(uuid, profileId);
    // A profile without a garden isn't an error; the section shows it as locked.
    if (response.status === 404 && response.data.code === "GARDEN_NOT_FOUND")
      return { data: null, status: 200 as const };
    return response;
  });
});

export const getProfileEmbed = query(GetProfileEmbedParams, async ({ uuid, profileId }) => {
  return fetchSection(APIEndpointName.EMBED, () => getProfileEmbedRequest(uuid, profileId));
});

export const getSelectedProfileEmbed = query(GetSelectedProfileEmbedParams, async ({ uuid }) => {
  return fetchSection(APIEndpointName.EMBED, () => getSelectedProfileEmbedRequest(uuid));
});

export const resolveUuidByUsername = query(ResolveUuidByUsernameParams, async ({ username }) => {
  return fetchSection(APIEndpointName.SEARCH, () => resolveUuidByUsernameRequest(username));
});

/** The current username of a player, unlike resolveUsernameByUuid, whose answer is kept for the whole build */
export const getUsername = query(ResolveUsernameByUuidParams, async ({ uuid }) => {
  return fetchSection(APIEndpointName.USERNAME, () => resolveUsernameByUuidRequest(uuid));
});

export const resolveUsernameByUuid = prerender(
  ResolveUsernameByUuidParams.extend({ version: z.string() }),
  async ({ uuid }) => fetchSection(APIEndpointName.USERNAME, () => resolveUsernameByUuidRequest(uuid)),
  { dynamic: true }
);

/** Give each build its own static catalog URL without changing the app's commit version. */
export const listResourcePacks = prerender(
  z.string(),
  async (_version) => fetchSection(APIEndpointName.RESOURCEPACK, () => listResourcePacksRequest()),
  { dynamic: true, inputs: () => [__PRERENDER_VERSION__] }
);

export const getAllStats = prerender(
  z.string(),
  async (_version) => (await fetchSection(APIEndpointName.STATS, () => getStatsConstantsRequest())) ?? [],
  { dynamic: true, inputs: () => [__PRERENDER_VERSION__] }
);

/** Fetch max-level enchantment lore strings */
export const listEnchantments = prerender(
  z.string(),
  async (_version) => (await fetchSection(APIEndpointName.ENCHANTMENTS, () => listEnchantmentsRequest())) ?? [],
  { dynamic: true, inputs: () => [__PRERENDER_VERSION__] }
);

// The homepage waits for leaderboards, and without a limit a stuck backend holds it for fetch's own 5 minutes.
const leaderboardTimeout = () => AbortSignal.timeout(10_000);

export const listLeaderboards = query(async () =>
  fetchSection(APIEndpointName.LEADERBOARDS, () => listLeaderboardsRequest({ signal: leaderboardTimeout() }))
);

// Every board is a backend call, and anyone can send a batch. The homepage asks for nine.
const MAX_LEADERBOARDS = 10;

export const getLeaderboard = query.batch(
  GetLeaderboardParams.extend(GetLeaderboardQueryParams.shape),
  async (boards) => {
    if (boards.length > MAX_LEADERBOARDS) error(400, "Too many leaderboards");
    const results = await Promise.allSettled(
      boards.map(({ leaderboard, ...params }) =>
        fetchSection(APIEndpointName.LEADERBOARDS, () =>
          getLeaderboardRequest(leaderboard, undefined, { query: params, signal: leaderboardTimeout() })
        )
      )
    );
    return (_, index) => {
      const result = results[index];
      if (result.status === "rejected") throw result.reason;
      return result.value;
    };
  }
);

export const getPlayerLeaderboardRanks = query(GetPlayerLeaderboardRanksParams, async ({ player }) =>
  fetchSection(APIEndpointName.LEADERBOARDS, () =>
    getPlayerLeaderboardRanksRequest(player, { signal: leaderboardTimeout() })
  )
);

export const getSourceInfo = query(async (): Promise<SourceInfo | null> => {
  try {
    const response = await getSourceInfoRequest({ cache: "no-store" });
    return response.status === 200 ? response.data : null;
  } catch (error) {
    logFailure("Source Info", "warn", { error });
    return null;
  }
});
