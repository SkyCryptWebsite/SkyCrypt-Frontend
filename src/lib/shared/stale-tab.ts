const CHECK_MS = 60_000;
const IDLE_MS = 10 * 60_000;
const SPREAD_MS = 30 * 60_000;
const COOLDOWN_MS = 60 * 60_000;
const LAST_RELOAD_KEY = "stale-tab-reload";

export function reloadWhenUnused(lastInput: () => number) {
  // Thousands of tabs notice a release at once; reloading together overloads the server.
  const earliest = Date.now() + Math.random() * SPREAD_MS;
  const interval = setInterval(() => {
    const now = Date.now();
    if (now < earliest) return;
    if (document.visibilityState !== "hidden" && now - lastInput() <= IDLE_MS) return;
    try {
      // Caches can serve the old build for minutes, so a tab may still look outdated after its reload.
      if (now - Number(sessionStorage.getItem(LAST_RELOAD_KEY)) < COOLDOWN_MS) return;
      sessionStorage.setItem(LAST_RELOAD_KEY, String(now));
    } catch {
      return;
    }
    location.reload();
  }, CHECK_MS);
  return () => clearInterval(interval);
}
