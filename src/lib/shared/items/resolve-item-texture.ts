import { readEnabledPacksCookie } from "#lib/shared/resource-packs";

const resolutionCache = new Map<string, Promise<string | undefined>>();

function resolverUrl(textureUrl: string, enabledPacks: string): string | null {
  const url = new URL(textureUrl, window.location.origin);
  const match = url.pathname.match(/^(.*\/api\/item\/)([^/]+)$/);
  if (!match) return null;
  url.pathname = `${match[1]}${match[2]}/resolve`;
  if (enabledPacks) url.searchParams.set("enabledPacks", enabledPacks);
  return url.toString();
}

/** The id of the resource pack an item's texture comes from, if any. */
export function resolveTexturePack(textureUrl: string, texturePack?: string): Promise<string | undefined> {
  const enabledPacks = readEnabledPacksCookie();
  const resolver = texturePack
    ? null
    : resolverUrl(textureUrl, enabledPacks === null ? "" : JSON.stringify(enabledPacks));
  if (!resolver) return Promise.resolve(texturePack);

  const cached = resolutionCache.get(resolver);
  if (cached) return cached;

  const resolution = fetch(resolver)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Failed to resolve item texture: ${response.status}`);
      return ((await response.json()) as { texture_pack?: string }).texture_pack;
    })
    .catch(() => {
      // Don't keep a network blip's fallback for the whole session.
      resolutionCache.delete(resolver);
      return undefined;
    });

  resolutionCache.set(resolver, resolution);
  return resolution;
}
