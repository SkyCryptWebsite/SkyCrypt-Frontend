import { EventEmitter, on } from "node:events";

/** What changed; live queries re-read the matching data. */
export type LiveEvent = "banners" | "posts";

// In-process only: running more than one instance per environment needs Postgres LISTEN/NOTIFY instead.
const events = new EventEmitter().setMaxListeners(0);

// Shared by every connected client, which would otherwise each re-run the query on every publish.
// Expires because banner visibility depends on the current time.
const MEMO_TTL_MS = 60_000;
const memo = new Map<string, { expires: number; value: Promise<unknown> }>();

function memoized<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  const value = load();
  const entry = { expires: Date.now() + MEMO_TTL_MS, value };
  memo.set(key, entry);
  value.catch(() => {
    if (memo.get(key) === entry) memo.delete(key);
  });
  return value;
}

export function publish(event: LiveEvent) {
  for (const key of memo.keys()) if (key.startsWith(`${event}:`)) memo.delete(key);
  events.emit(event);
}

/**
 * Yields `load()` now and again after every matching `publish`. For `query.live`. `key` must distinguish calls whose
 * `load` returns different data. Pass the request's `signal`: SvelteKit's `return()` on disconnect is queued behind the
 * pending `await` below until the next publish, so without it every disconnected client (listener, request, socket)
 * stays in memory.
 */
export async function* watch<T>(event: LiveEvent, load: () => Promise<T>, key = "", signal?: AbortSignal) {
  const memoKey = `${event}:${key}`;
  if (signal?.aborted) return;
  // Listens before the first load, so a publish during it isn't missed.
  const changes = on(events, event, { signal });
  try {
    yield await memoized(memoKey, load);
    for await (const _ of changes) yield await memoized(memoKey, load);
  } catch (error) {
    if (!signal?.aborted) throw error;
  } finally {
    // A client that leaves after the first value never entered the loop that would remove the listener.
    await changes.return?.();
  }
}
