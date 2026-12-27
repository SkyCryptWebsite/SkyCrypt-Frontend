import { building } from "$app/env";
import { SERVER_API_TOKEN } from "$app/env/private";
import { PUBLIC_SERVER_API_URL } from "$app/env/public";
import { getRequestEvent } from "$app/server";
import { toBackendPath } from "./backend-path";
import { getBody } from "./response-body";

const baseUrl = PUBLIC_SERVER_API_URL.replace(/\/api\/?$/, "");

const backendHeaders = {
  "X-API-Token": SERVER_API_TOKEN,
  // Answer without the coop member names that still need a Mojang lookup; Username.svelte loads them.
  "X-Defer-Names": "true"
};

/** Send queries through `query`: toBackendPath escapes a `?` in the URL, as a path param could smuggle one in. */
type CustomFetchOptions = RequestInit & { query?: Record<string, string | number> };

export const customFetch = async <T>(url: string, { query, ...options }: CustomFetchOptions): Promise<T> => {
  const event = getRequestEvent();
  const requestUrl = new URL(`${baseUrl}${toBackendPath(url)}`);
  for (const [key, value] of Object.entries(query ?? {})) requestUrl.searchParams.set(key, String(value));

  const headers: Record<string, string> = {
    ...Object.fromEntries(event.request.headers),
    ...(options.headers as Record<string, string>),
    ...backendHeaders
  };
  // Lets CI prerender through the Cloudflare maintenance redirect. Read at runtime so the secret is never bundled.
  if (building && process.env.MAINTENANCE_BYPASS_TOKEN) {
    headers["X-Maintenance-Bypass"] = process.env.MAINTENANCE_BYPASS_TOKEN;
  }

  // During prerender, event.fetch resolves URLs on ORIGIN's host through the app's own router, so the
  // backend (served on that same host) is never reached and every call 404s. Use the global fetch instead.
  const response = await (building ? fetch : event.fetch)(requestUrl, { ...options, headers });
  const data = await getBody<T>(response);

  return { status: response.status, data, headers: response.headers } as T;
};
