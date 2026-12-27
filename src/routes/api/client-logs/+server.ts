import { error } from "@sveltejs/kit";
import { sanitizeClientLog } from "#lib/server/client-logs";
import { allowAction } from "#lib/server/rate-limit";
import type { RequestHandler } from "./$types";

const MAX_BODY_BYTES = 8192;

/** Unauthenticated, because logged-out visitors hit errors too, so nothing in the payload can be trusted. */
export const POST: RequestHandler = async ({ request, url, locals, getClientAddress }) => {
  const source = request.headers.get("origin") ?? request.headers.get("referer");
  // url comes from the runtime ORIGIN; Host and X-Forwarded-Host hold the internal Traefik hostname behind nginx.
  if (!source || !URL.canParse(source) || new URL(source).host !== url.host) error(403, "Invalid origin");
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) error(413, "Payload too large");
  let address = "unknown";
  try {
    address = getClientAddress();
  } catch {
    // ADDRESS_HEADER is set but missing on this request; rate limit it with the other unidentified clients.
  }
  if (!allowAction(`log:${address}`, 30, 60_000)) {
    // Looping tabs on old builds send millions of these a day; logging each rejection would flood HyperDX.
    locals.log.discard();
    error(429, "Too many requests");
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) error(413, "Payload too large");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    error(400, "Invalid JSON");
  }

  const entry = sanitizeClientLog(body);
  if (entry) {
    locals.log.set({ source: "client", client: entry.client });
    locals.log.setLevel(entry.level);
  } else {
    locals.log.discard();
  }
  return new Response(null, { status: 204 });
};
