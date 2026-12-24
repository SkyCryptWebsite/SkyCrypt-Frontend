import { createHmac } from "node:crypto";
import type { BrowserContext } from "@playwright/test";

/** Signs the browser in with a session that's already in the database. */
export async function addSessionCookie(context: BrowserContext, baseURL: string, token: string) {
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!).update(token).digest("base64");
  const value = encodeURIComponent(`${token}.${signature}`);
  // Production builds, which CI tests, only read the `__Secure-` cookie.
  await context.addCookies([
    { name: "better-auth.session_token", value, url: baseURL },
    { name: "__Secure-better-auth.session_token", value, domain: new URL(baseURL).hostname, path: "/", secure: true }
  ]);
}
