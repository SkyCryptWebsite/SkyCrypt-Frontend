import { browser } from "$app/env";

const locale = (browser && navigator.language) || "en-US";

/** A post's publish date in the visitor's own locale, or "" when it has none. */
export function formatPostDate(iso: string | null) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
  } catch {
    // A malformed `navigator.language` throws, which would take the whole page down.
    return iso;
  }
}
