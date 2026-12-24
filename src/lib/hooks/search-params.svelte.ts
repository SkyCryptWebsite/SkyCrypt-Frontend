import { goto } from "$app/navigation";
import { page } from "$app/state";

type Params = Record<string, string | number>;

/**
 * Typed URL search params with defaults, so table views are shareable and survive reloads. Values equal to their
 * default are left out of the URL; changing anything but `page` or `request` (the open detail panel) returns to page 1.
 * Values missing from `allowed` fall back to the default, so an edited or outdated link still opens.
 */
export function useSearchParams<T extends Params>(defaults: T, allowed: { [K in keyof T]?: readonly T[K][] } = {}) {
  return {
    get current() {
      const values = { ...defaults };
      for (const key in defaults) {
        const raw = page.url.searchParams.get(key);
        if (raw === null) continue;
        const value = (typeof defaults[key] === "number" ? Number(raw) : raw) as T[typeof key];
        if (typeof value === "number" && (!Number.isInteger(value) || value < 1)) continue;
        if (allowed[key] && !allowed[key].includes(value)) continue;
        values[key] = value;
      }
      return values;
    },
    /** Adds a history entry, so Back undoes it. Pass `replace` for typing and corrections. */
    set(updates: Partial<T>, { replace = false } = {}) {
      // A throwaway copy to build the next URL, so it doesn't need to be reactive.
      // eslint-disable-next-line svelte/prefer-svelte-reactivity
      const url = new URL(page.url.href);
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === defaults[key]) url.searchParams.delete(key);
        else url.searchParams.set(key, String(value));
      }
      if (!("page" in updates) && !("request" in updates)) url.searchParams.delete("page");
      // eslint-disable-next-line svelte/no-navigation-without-resolve -- Derived from the current URL, which includes the base path.
      return goto(url, { replace, reset: false });
    }
  };
}
