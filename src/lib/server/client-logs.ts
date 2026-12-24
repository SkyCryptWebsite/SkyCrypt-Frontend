export type ClientLogLevel = "info" | "warn" | "error";
export type ClientLogEntry = { level: ClientLogLevel; client: Record<string, unknown> };

const MAX_STRING = 500;
const MAX_STACK = 2000;
const MAX_EXTRA_KEYS = 20;
const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
// Keys evlog's client adds itself, or that we handle explicitly below.
const RESERVED = new Set(["timestamp", "level", "service", "tag", "message", "error"]);
// Browser extensions and the ad/consent scripts throw into our page; we can't fix those.
const THIRD_PARTY =
  /-extension:\/\/|p\.cpx\.to|nitropay\.com|googletag|GVLError|privacymanager\.io|btloader\.com|window\.ethereum/;
// The browser delivers the skipped notifications next frame, so nothing breaks; one Edge tab sent 1,800 an hour.
// Still dropped here because tabs opened before hooks.client.ts filtered it keep sending it.
const BENIGN = /^ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)/;
// The connection dropped while the browser refetched the service worker; it retries on the next page. This was 94% of
// error logs. A broken or blocked worker reports another reason, which is kept.
const WORKER_FETCH_FAILED =
  /^Failed to register a ServiceWorker .*: An unknown error occurred when fetching the script\.$/;
const TRANSIENT =
  /^(?:Load failed|Failed to fetch|NetworkError when attempting to fetch resource\.|Fetch is aborted)$|dynamically imported module|Importing a module script failed/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const clip = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : undefined);

/**
 * Turns an untrusted browser payload into a flat, size-capped record, or null when it should be dropped (debug/trace or
 * malformed). Everything lands under `client`, so it can never overwrite server-set fields like `level` or `path`.
 */
export function sanitizeClientLog(body: unknown): ClientLogEntry | null {
  if (!isRecord(body)) return null;
  const level = body.level === "fatal" ? "error" : body.level;
  if (level !== "info" && level !== "warn" && level !== "error") return null;

  const client: Record<string, unknown> = {};
  const tag = clip(body.tag, 100);
  const message = clip(body.message, MAX_STRING);
  if (message && (THIRD_PARTY.test(message) || BENIGN.test(message))) return null;
  if (tag) client.tag = tag;
  if (message) client.message = message;

  if (typeof body.timestamp === "string" && !Number.isNaN(Date.parse(body.timestamp))) {
    client.timestamp = new Date(body.timestamp).toISOString();
  }

  let transient = false;
  if (isRecord(body.error)) {
    const error = {
      name: clip(body.error.name, 100),
      message: clip(body.error.message, MAX_STRING),
      stack: clip(body.error.stack, MAX_STACK)
    };
    if (THIRD_PARTY.test(`${error.name} ${error.message} ${error.stack}`)) return null;
    if (WORKER_FETCH_FAILED.test(error.message ?? "")) return null;
    transient = TRANSIENT.test(error.message ?? "");
    client.error = error;
  }

  let extras = 0;
  for (const [key, value] of Object.entries(body)) {
    if (RESERVED.has(key) || !KEY_PATTERN.test(key) || extras >= MAX_EXTRA_KEYS) continue;
    if (typeof value === "string") client[key] = value.slice(0, MAX_STRING);
    else if (typeof value === "number" || typeof value === "boolean") client[key] = value;
    else continue;
    extras++;
  }

  return { level: transient && level === "error" ? "warn" : level, client };
}

/** Fixed-window limiter per key. In-memory, so running multiple replicas needs a shared store such as Redis. */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key: string): boolean => {
    const t = now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= t) {
      hits.set(key, { count: 1, resetAt: t + windowMs });
      return true;
    }
    entry.count++;
    return entry.count <= limit;
  };
}

export const allowClientLog = createRateLimiter(30, 60_000);
