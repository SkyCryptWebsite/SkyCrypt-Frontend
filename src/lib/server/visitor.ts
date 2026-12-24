const linkPreviewAgents =
  /bot\b|crawl|spider|slurp|preview|facebookexternalhit|embed|whatsapp|telegram|slack|headless|lighthouse/i;

/**
 * Whether a person opened the page in a browser, so nobody reads the social tags in its head. Anything doubtful counts
 * as a crawler: a visitor taken for one only waits longer, while a crawler taken for a visitor loses the link preview.
 */
export function isBrowserVisit(headers: Headers): boolean {
  return (
    // Browsers send this on every page they open; most crawlers don't.
    headers.get("sec-fetch-dest") === "document" &&
    headers.get("x-verified-bot") !== "true" &&
    headers.get("x-known-bot") !== "true" &&
    !linkPreviewAgents.test(headers.get("user-agent") ?? "")
  );
}
