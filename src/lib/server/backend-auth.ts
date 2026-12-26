import { timingSafeEqual } from "node:crypto";
import { SERVER_API_TOKEN } from "$app/env/private";
import { error } from "@sveltejs/kit";

/** Nginx doesn't route these; the token keeps them closed if a proxy rule ever exposes `/api/internal`. */
export function requireBackendToken(request: Request) {
  const provided = Buffer.from(request.headers.get("x-api-token") ?? "");
  // The Go backend trims the token before sending it.
  const expected = Buffer.from(SERVER_API_TOKEN.trim());
  // Like Go's subtle.ConstantTimeCompare on the backend, only the token's length leaks.
  if (!expected.length || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    error(401, "Unauthorized");
  }
}
