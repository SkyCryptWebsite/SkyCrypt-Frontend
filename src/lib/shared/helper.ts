import { getEnchantmentsContext } from "$ctx";
import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import prettyMilliseconds from "pretty-ms";
import { RARITY_COLORS } from "#lib/shared/constants/rarities";
import { mcTextToHTML } from "#lib/shared/mc-text";

export { prettyMilliseconds as formatTime };

/** Check whether an enchantment is at its maximum level according to the backend constants. */
export function isMaxEnchantment(enchantment: string): boolean {
  return getEnchantmentsContext().current.includes(enchantment);
}

/**
 * Formats a number using the compact notation (e.g., 1.2K, 3.4M).
 *
 * @param n - The number to format.
 * @param digits - The number of decimal places to include (default is 2).
 * @returns The formatted number as a string.
 */
export function formatNumber(n: number, digits = 2) {
  return Intl.NumberFormat("en-US", {
    notation: "compact",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
    .format(n)
    .replace(/\.0+([A-Za-z])?$/, "$1");
}

// Intl.DurationFormat is Baseline 2025; the padded fallback covers older browsers.
const runTimeFormat =
  typeof Intl.DurationFormat === "function"
    ? new Intl.DurationFormat("en", { style: "digital", hoursDisplay: "auto", minutes: "2-digit" })
    : null;

/** Formats a run time in milliseconds as `mm:ss`, or `h:mm:ss` once it passes an hour. */
export function formatRunTime(ms: number, format = runTimeFormat) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (format) return format.format({ hours, minutes, seconds });

  const mmss = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return hours > 0 ? `${hours}:${mmss}` : mmss;
}

/**
 * Converts a string to title case
 *
 * @param {string} string
 * @returns {string}
 */
export function titleCase(string: string): string {
  return string
    .replaceAll(" ", "_")
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Returns the tailwind css color class for a rarity
 *
 * @param {string} rarity The rarity of the item
 * @param {"bg" | "text"} type The type of color to get
 * @returns {string} The tailwind css color class
 */
export function getRarityClass(rarity: string, type: "bg" | "text", important?: true): string {
  const rarityColor = RARITY_COLORS[rarity.toLowerCase()];
  return rarityColor ? `${type}-minecraft-${rarityColor}${important ? "!" : ""}` : "";
}

/**
 * Convert Minecraft lore to HTML
 *
 * @param {string} text Minecraft lore with color and formatting codes
 * @param {boolean} formatTime Whether to format timestamps in the lore
 * @returns {string} HTML
 */
export function renderLore(
  text: string,
  formatTime: boolean = true,
  index?: number,
  options?: { breakSpaces?: boolean; breakDashes?: boolean }
): string {
  let lore = mcTextToHTML({ mcString: text, index });

  const breakSpaces = options?.breakSpaces ?? true;
  const breakDashes = options?.breakDashes ?? true;

  if (breakSpaces) {
    // mcTextToHTML converts spaces to non-breaking spaces for formatting, but lore/tooltips need normal wrapping.
    lore = lore.replaceAll("&nbsp;", " ").replaceAll("\u00A0", " ");
  }

  if (breakDashes) {
    // Keep numeric ranges like `7-16` on the same line in tooltips.
    lore = lore.replaceAll(/(\d)-(\d)/g, "$1&#8209;$2");
  }

  if (formatTime) {
    const timestamp = lore.match(/{TIMESTAMP:(\d+)}/)?.[1];
    if (timestamp) {
      const formattedTime = format(Number(timestamp), "MMM dd, yyyy, h:mm a", {
        in: tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
      });
      lore = lore.replace(/{TIMESTAMP:\d+}/g, formattedTime);
    }
  }

  return lore;
}

/**
 * Removes Minecraft formatting codes from a string
 *
 * @param {string} string
 * @returns {string}
 */
export function removeFormatting(string: string): string {
  return string.replaceAll(/§[0-9a-z]/g, "");
}

/**
 * Returns a new array with unique elements based on the specified key.
 *
 * @template T - The type of elements in the array.
 * @param {T[]} arr - The array to filter for unique elements.
 * @param {string} key - The key to determine uniqueness.
 * @returns {T[]} A new array with unique elements based on the specified key.
 */
export function uniqBy<T>(arr: T[], key: string): T[] {
  const seen = new Set();
  return arr.filter((item) => {
    const k = (item as Record<string, unknown>)[key];
    return seen.has(k) ? false : seen.add(k);
  });
}

const PROFILE_PATH = /^(?:[\da-f]{8}(?:-?[\da-f]{4}){3}-?[\da-f]{12}|[\w ]{1,16})(?:\/(?:[a-z][^/]*|[\da-f]{32}))?$/i;

/** Whether a search is a username or UUID, optionally followed by `/` and a profile name or ID. */
export function validateURL(url: string): boolean {
  return PROFILE_PATH.test(url.trim());
}

export function calculatePercentage(value: number, total: number): string {
  if (total === 0 || value === 0) {
    return "0";
  }

  return Math.floor((value / total) * 100).toString();
}
