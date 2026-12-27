import { isHttpError } from "@sveltejs/kit";

export const SESSION_EXPIRED = "Your session has expired. Sign in again in another tab, then retry.";

/** What the server told the user, or `fallback` for unexpected errors. SvelteKit's `HttpError` isn't an `Error`. */
export function errorMessage(error: unknown, fallback: string) {
  if (!isHttpError(error) || error.status >= 500) return fallback;
  // The client gets only the status of an error thrown in `hooks.server.ts`; over HTTP/2 the message is empty.
  if (error.status === 401) return SESSION_EXPIRED;
  return error.body.message || fallback;
}
