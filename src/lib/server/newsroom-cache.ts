type Key = "banners" | "posts";

// Scheduled posts and banners go live on their own, without an `invalidate`.
const TTL_MS = 60_000;
const cache = new Map<Key, { expires: number; value: Promise<unknown> }>();

/** Every page asks for these, so visitors share one query. */
export function cached<T>(key: Key, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  const value = load();
  const entry = { expires: Date.now() + TTL_MS, value };
  cache.set(key, entry);
  value.catch(() => {
    if (cache.get(key) === entry) cache.delete(key);
  });
  return value;
}

export function invalidate(key: Key) {
  cache.delete(key);
}
