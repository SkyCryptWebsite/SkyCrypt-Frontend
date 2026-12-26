const ENABLED_PACKS_COOKIE = "enabledPacks";
const COOKIE_EXPIRY = "Fri, 31 Dec 9999 23:59:59 GMT";

function readCookie(name: string): string | null {
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie?.slice(name.length + 1) ?? null;
}

function parsePackIds(value: string | null): string[] | null {
  if (value === null) return null;

  try {
    const decoded = decodeURIComponent(value);
    const parsed: unknown = JSON.parse(decoded);
    if (!Array.isArray(parsed) || !parsed.every((entry) => typeof entry === "string")) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function serializePackIds(packIds: string[]): string {
  return JSON.stringify(packIds);
}

export function readEnabledPacksCookie(): string[] | null {
  return parsePackIds(readCookie(ENABLED_PACKS_COOKIE));
}

export function writeEnabledPacksCookie(enabledPacks: string[]): void {
  const value = encodeURIComponent(serializePackIds(enabledPacks));
  document.cookie = `${ENABLED_PACKS_COOKIE}=${value}; expires=${COOKIE_EXPIRY}; path=/; SameSite=Lax`;
}
