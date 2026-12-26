import { getEnchantmentsContext } from "$ctx";
import { format } from "date-fns";
import prettyMilliseconds from "pretty-ms";
import { RARITY_COLORS } from "#lib/shared/constants/rarities";
import mcTextToHTML from "#lib/shared/mc-text/parser/mcTextToHTML";

export { prettyMilliseconds as formatTime };

export function isMaxEnchantment(enchantment: string): boolean {
  return getEnchantmentsContext().current.includes(enchantment);
}

/** Compact notation (1.2K, 3.4M), without decimals that are all zero. */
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

export function titleCase(string: string): string {
  return string
    .replaceAll(" ", "_")
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getRarityClass(rarity: string, type: "bg" | "text", important?: true): string {
  const rarityColor = RARITY_COLORS[rarity.toLowerCase()];
  return rarityColor ? `${type}-minecraft-${rarityColor}${important ? "!" : ""}` : "";
}

/** `index` staggers the rainbow animation. */
export function renderLore(text: string, index?: number): string {
  return (
    mcTextToHTML({ mcString: text, index })
      // Keep numeric ranges like `7-16` on the same line in tooltips.
      .replaceAll(/(\d)-(\d)/g, "$1&#8209;$2")
      .replaceAll(/{TIMESTAMP:(\d+)}/g, (_, timestamp) => format(Number(timestamp), "MMM dd, yyyy, h:mm a"))
  );
}

export function removeFormatting(string: string): string {
  return string.replaceAll(/§[0-9a-z]/g, "");
}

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
