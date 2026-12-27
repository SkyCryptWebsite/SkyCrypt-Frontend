interface ProfileResponse {
  properties: { name: string; value: string; signature?: string }[];
}

const RATE_LIMIT_COOLDOWN_MS = 60_000;
let rateLimitedUntil = 0;

class MojangRateLimitError extends Error {}

export const isMojangRateLimit = (error: unknown) => error instanceof MojangRateLimitError;

/** Looks up a player's skin and cape texture URLs through the Mojang session server. */
export async function fetchSkinTextures(uuid: string, now: () => number = Date.now) {
  if (now() < rateLimitedUntil) throw new MojangRateLimitError("Mojang session server is rate limiting us");

  const response = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`, {
    signal: AbortSignal.timeout(5000)
  });
  if (response.status === 429) {
    rateLimitedUntil = now() + RATE_LIMIT_COOLDOWN_MS;
    throw new MojangRateLimitError("Mojang session server returned 429");
  }
  if (!response.ok) throw new Error(`Mojang session server returned ${response.status}`);

  const profile = (await response.json()) as ProfileResponse;
  const texturesProperty = profile.properties.find((prop) => prop.name === "textures");

  if (!texturesProperty?.value) {
    throw new Error("No texture properties found");
  }

  const texturesJson: { textures?: Partial<Record<"SKIN" | "CAPE", { url?: string }>> } = JSON.parse(
    atob(texturesProperty.value)
  );
  const skinUrl = texturesJson.textures?.SKIN?.url?.replace(/^http:/, "https:");
  const capeUrl = texturesJson.textures?.CAPE?.url?.replace(/^http:/, "https:");

  if (!skinUrl) {
    throw new Error("No skin URL present in texture payload");
  }

  return { skinUrl, capeUrl };
}

export type SkinTextures = Awaited<ReturnType<typeof fetchSkinTextures>>;

/** Caches lookups per UUID, sharing one in-flight request. */
export function createSkinTexturesCache(
  fetchTextures: (uuid: string) => Promise<SkinTextures>,
  ttlMs: number,
  failureTtlMs: number,
  maxEntries: number,
  now: () => number = Date.now
) {
  const cache = new Map<string, { expiresAt: number; textures: Promise<SkinTextures> }>();
  return (uuid: string): Promise<SkinTextures> => {
    const key = uuid.replaceAll("-", "").toLowerCase();
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now()) return hit.textures;

    cache.delete(key);
    if (cache.size >= maxEntries) cache.delete(cache.keys().next().value!);
    const textures = fetchTextures(key);
    const entry = { expiresAt: now() + ttlMs, textures };
    cache.set(key, entry);
    textures.catch(() => {
      entry.expiresAt = now() + failureTtlMs;
    });
    return textures;
  };
}

// Mojang rate limits the session server per IP, and every visitor's 3D skin goes through this server.
export const cachedSkinTextures = createSkinTexturesCache(fetchSkinTextures, 6 * 60 * 60 * 1000, 5 * 60 * 1000, 5000);

// nmsr sends CORS headers, which the 3D viewer needs to load a skin.
export const fallbackSkinTextures = (uuid: string): SkinTextures => ({
  skinUrl: `https://nmsr.nickac.dev/skin/${uuid.replaceAll("-", "").toLowerCase()}`,
  capeUrl: undefined
});
