import { afterEach, expect, it, vi } from "vitest";
import { patreonCreatorToken } from "#lib/server/db/schema";
import { verifyPatreonMembership } from "./patreon";

const { stored } = vi.hoisted(() => ({ stored: { accessToken: "", refreshToken: "", expiresAt: null } }));
vi.mock("$app/env/private", () => ({
  PATREON_CLIENT_ID: "client",
  PATREON_CLIENT_SECRET: "secret",
  PATREON_CREATOR_ACCESS_TOKEN: "configured-access",
  PATREON_CREATOR_REFRESH_TOKEN: "configured",
  PATREON_CAMPAIGN_ID: "campaign"
}));
vi.mock("$app/env/public", () => ({ PUBLIC_PATREON_COLORED_HEART_CENTS: 500, PUBLIC_PATREON_ANY_EMOJI_CENTS: 1000 }));
vi.mock("#lib/server/db", () => ({
  db: {
    select: () => ({
      from: (table: unknown) => ({
        where: () => ({ limit: () => [table === patreonCreatorToken ? { ...stored } : { patreonUserId: "patron" }] })
      })
    }),
    insert: () => ({ values: () => ({ onConflictDoNothing: () => {}, onConflictDoUpdate: () => {} }) }),
    update: () => ({ set: (row: object) => ({ where: () => Object.assign(stored, row) }) })
  }
}));

/** Patreon, which only accepts the access token `fresh` and one refresh token. */
function patreon(refreshToken: string | null, refusal = 401) {
  const refreshes: (string | null)[] = [];
  vi.stubGlobal("fetch", async (url: string | URL, { headers, body }: RequestInit) => {
    if (String(url).endsWith("/token")) {
      const sent = (body as URLSearchParams).get("refresh_token");
      refreshes.push(sent);
      if (sent !== refreshToken) return new Response(null, { status: refusal });
      return Response.json({ access_token: "fresh", refresh_token: "next", expires_in: 60 * 60 });
    }
    const accepted = (headers as Record<string, string>).Authorization === "Bearer fresh";
    const member = { id: "member", relationships: { user: { data: { id: "patron" } } } };
    return Response.json({ data: [member] }, { status: accepted ? 200 : 401 });
  });
  return refreshes;
}

afterEach(() => vi.unstubAllGlobals());

it("uses new creator tokens from the environment once Patreon refuses the stored ones", async () => {
  Object.assign(stored, { accessToken: "expired", refreshToken: "revoked", expiresAt: null });
  const refreshes = patreon("configured");
  await verifyPatreonMembership("user-1");
  expect(refreshes).toEqual(["revoked", "configured"]);
  expect(stored).toMatchObject({ accessToken: "fresh", refreshToken: "next" });
});

it("keeps the stored creator tokens when the ones from the environment don’t work either", async () => {
  Object.assign(stored, { accessToken: "expired", refreshToken: "revoked", expiresAt: null });
  patreon(null);
  await expect(verifyPatreonMembership("user-2")).rejects.toMatchObject({ code: "not_configured" });
  expect(stored).toMatchObject({ accessToken: "expired", refreshToken: "revoked" });
});

it("doesn’t replace the stored creator tokens while Patreon is down", async () => {
  Object.assign(stored, { accessToken: "expired", refreshToken: "revoked", expiresAt: null });
  const refreshes = patreon("configured", 503);
  await expect(verifyPatreonMembership("user-3")).rejects.toThrow();
  expect(refreshes).toEqual(["revoked"]);
});
