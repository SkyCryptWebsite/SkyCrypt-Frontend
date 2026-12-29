// As long as the server's cache: asking sooner returns the same data.
const FRESH_MS = 60_000;

/** Returns a function to call whenever a refresh might be due. */
export function refreshWhenStale(refresh: () => void) {
  let refreshedAt = -Infinity;
  return () => {
    if (document.visibilityState === "hidden" || !navigator.onLine) return;
    if (Date.now() - refreshedAt < FRESH_MS) return;
    refreshedAt = Date.now();
    refresh();
  };
}
