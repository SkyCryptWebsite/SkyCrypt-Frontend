// Per process, like `live.ts`: several instances would each allow the full amount.
const actions = new Map<string, number[]>();

/** Counts an action and returns `false` when `key` already did it `max` times within `windowMs`. */
export function allowAction(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (actions.size > 10_000) {
    for (const [other, times] of actions) if ((times.at(-1) ?? 0) < now - 3_600_000) actions.delete(other);
  }
  const recent = (actions.get(key) ?? []).filter((time) => time > now - windowMs);
  if (recent.length >= max) return false;
  actions.set(key, [...recent, now]);
  return true;
}
