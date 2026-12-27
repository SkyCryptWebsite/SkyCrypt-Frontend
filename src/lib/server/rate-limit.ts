// Per process, like `live.ts`: several instances would each allow the full amount.
const actions = new Map<string, { times: number[]; endsAt: number }>();

/** Counts an action and returns `false` when `key` already did it `max` times within `windowMs`. */
export function allowAction(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (actions.size > 10_000) for (const [other, { endsAt }] of actions) if (endsAt <= now) actions.delete(other);
  const recent = (actions.get(key)?.times ?? []).filter((time) => time > now - windowMs);
  if (recent.length >= max) return false;
  actions.set(key, { times: [...recent, now], endsAt: now + windowMs });
  return true;
}

/** When the window of `key`'s last action ends, or `null` when it's over. */
export function nextActionAt(key: string) {
  const endsAt = actions.get(key)?.endsAt ?? 0;
  return endsAt > Date.now() ? new Date(endsAt) : null;
}
