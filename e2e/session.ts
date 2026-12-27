import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import type { BrowserContext } from "@playwright/test";

// CI sets the secret in the environment, which wins over the file.
if (existsSync(".env")) process.loadEnvFile(".env");
export const { DATABASE_URL, BETTER_AUTH_SECRET } = process.env;
// These tests write to the database, so they never run against a remote one.
export const local = !!DATABASE_URL && ["localhost", "127.0.0.1"].includes(new URL(DATABASE_URL).hostname);

/** Signs the browser in with a session that's already in the database. */
export async function addSessionCookie(context: BrowserContext, baseURL: string, token: string) {
  const signature = createHmac("sha256", BETTER_AUTH_SECRET!).update(token).digest("base64");
  const value = encodeURIComponent(`${token}.${signature}`);
  // Production builds, which CI tests, only read the `__Secure-` cookie.
  await context.addCookies([
    { name: "better-auth.session_token", value, url: baseURL },
    { name: "__Secure-better-auth.session_token", value, domain: new URL(baseURL).hostname, path: "/", secure: true }
  ]);
}
