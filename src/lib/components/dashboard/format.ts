const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

/** Dates are shown in UTC so staff in different time zones see the same values. */
export const formatDate = (value: Date | string) => dateFormat.format(new Date(value));
export const formatDateTime = (value: Date | string) => `${dateTimeFormat.format(new Date(value))} UTC`;
const localFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short"
});
/** For publish dates: the viewer picks them in their own time zone, so they're shown in it too. */
export const formatLocalDateTime = (value: Date) => localFormat.format(value);
export const formatNumber = (value: number) => value.toLocaleString("en-US");

const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000]
] as const;

/** "9 days ago"; pair it with the exact date in a title. */
export function formatAgo(value: Date | string, now = Date.now()) {
  const elapsed = new Date(value).getTime() - now;
  for (const [unit, ms] of UNITS) {
    if (Math.abs(elapsed) >= ms) return relativeFormat.format(Math.trunc(elapsed / ms), unit);
  }
  return "just now";
}
