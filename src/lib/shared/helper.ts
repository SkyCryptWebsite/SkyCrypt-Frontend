import { getEnchantmentsContext } from "$ctx";
import prettyMilliseconds from "pretty-ms";
import { RARITY_COLORS } from "#lib/shared/constants/rarities";
import mcTextToHTML from "#lib/shared/mc-text/parser/mcTextToHTML";

export { prettyMilliseconds as formatTime };

export function isMaxEnchantment(enchantment: string): boolean {
  return getEnchantmentsContext().current.includes(enchantment);
}

// By number of decimals, because building a formatter costs far more than using one.
const compactFormats: Intl.NumberFormat[] = [];
const decimalFormats: Intl.NumberFormat[] = [];

/** Compact notation (1.2K, 3.4M), without decimals that are all zero. */
export function formatNumber(n: number, digits = 2) {
  compactFormats[digits] ??= new Intl.NumberFormat("en-US", {
    notation: "compact",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
  return compactFormats[digits].format(n).replace(/\.0+([A-Za-z])?$/, "$1");
}

/** Full notation (1,234.5), rounded to at most `digits` decimals. A missing number is an empty string. */
export function format(n: number | null | undefined, digits = 10) {
  if (n == null || Number.isNaN(n)) return "";
  decimalFormats[digits] ??= new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, signDisplay: "negative" });
  return decimalFormats[digits].format(n);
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

const relativeFormat = new Intl.RelativeTimeFormat("en");
const RELATIVE_UNITS = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1]
] as const;

/** "4 years ago" or "in 5 hours" */
export function timeAgo(date: string | number | Date) {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  const [unit, size] = RELATIVE_UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? ["second", 1];
  return relativeFormat.format(Math.round(seconds / size), unit);
}

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit"
});

/** "07 December 2026 at 16:05" */
export const dateTime = (date: string | number | Date) => dateTimeFormat.format(new Date(date));

const loreDateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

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
      // Keeps ranges like `7-16` on one line. The Minecraft font has no non-breaking hyphen.
      .replaceAll(/\d+-\d+/g, '<span class="whitespace-nowrap">$&</span>')
      .replaceAll(/{TIMESTAMP:(\d+)}/g, (_, timestamp) => loreDateFormat.format(Number(timestamp)))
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

export function calculatePercentage(value: number, total: number): string {
  if (total === 0 || value === 0) {
    return "0";
  }

  return Math.floor((value / total) * 100).toString();
}
