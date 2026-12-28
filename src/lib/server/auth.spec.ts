import { log } from "evlog";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McIdLink, McIdProfile } from "./minecraft-accounts";

interface McIdConfig {
  providerId: string;
  getUserInfo: (tokens: { accessToken?: string }) => Promise<Record<string, unknown> | null>;
  mapProfileToUser?: (profile: Record<string, unknown>) => Record<string, unknown>;
}

const { state, genericOAuth, betterAuth } = vi.hoisted(() => ({
  state: { locals: {} as { pendingMcIdProfile?: McIdProfile; pendingMcIdLink?: McIdLink } },
  genericOAuth: vi.fn((options: { config: unknown[] }) => ({ id: "generic-oauth", options })),
  betterAuth: vi.fn((options: unknown) => options)
}));
vi.mock("$app/env/private", async (original) => ({
  ...(await original<object>()),
  BETTER_AUTH_SECRET: "secret",
  ORIGIN: "http://localhost",
  MC_ID_CLIENT_ID: "client",
  MC_ID_CLIENT_SECRET: "secret"
}));
vi.mock("$app/server", () => ({ getRequestEvent: () => state }));
vi.mock("#lib/server/db", () => ({ db: {} }));
vi.mock("better-auth/minimal", () => ({ betterAuth }));
vi.mock("better-auth/plugins", async (original) => ({ ...(await original<object>()), genericOAuth }));

await import("./auth");
const options = betterAuth.mock.calls[0][0] as {
  logger: { log: (level: "warn" | "error", message: string, ...args: unknown[]) => void };
  plugins: { id: string }[];
  databaseHooks: { account: Record<"create" | "update", { after: (link: McIdLink) => Promise<void> }> };
};
const mcId = genericOAuth.mock.calls[0][0].config[0] as McIdConfig;

const profile = {
  sub: "mc-1",
  accounts: [{ uuid: "069a79f444e94726a5befca90e38aaf5", username: "Notch", primary: true }]
};
const link: McIdLink = { id: "link", accountId: "mc-1", userId: "user", providerId: "mc-id" };

/** Better Auth's generic OAuth plugin reads a profile this way. */
async function readProfile(accessToken?: string) {
  const raw = await mcId.getUserInfo({ accessToken });
  return raw && { ...raw, ...mcId.mapProfileToUser?.(raw) };
}

it("sends Better Auth's own errors through evlog, which hides query values", () => {
  const output = vi.spyOn(console, "error").mockImplementation(() => {});
  const logged = vi.spyOn(log, "error").mockImplementation(() => {});
  const error = new Error("Failed query: select\nparams: token");

  options.logger.log("error", "INTERNAL_SERVER_ERROR", error);

  expect(logged).toHaveBeenCalledWith(
    expect.objectContaining({ action: "better_auth.log", message: "INTERNAL_SERVER_ERROR", error })
  );
  expect(output).not.toHaveBeenCalled();
});

describe("MC-ID linking", () => {
  beforeEach(() => {
    state.locals = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(profile))
    );
  });

  it("keeps the profile for the link Better Auth stores afterwards", async () => {
    expect(await readProfile("token")).toEqual({ ...profile, name: "", emailVerified: false });
    expect(state.locals.pendingMcIdProfile).toMatchObject(profile);

    for (const event of ["create", "update"] as const) {
      delete state.locals.pendingMcIdLink;
      await options.databaseHooks.account[event].after(link);
      expect(state.locals.pendingMcIdLink).toEqual(link);
    }
  });

  it("ignores other providers and an MC-ID account the profile doesn't belong to", async () => {
    await readProfile("token");
    await options.databaseHooks.account.create.after({ ...link, providerId: "patreon" });
    await options.databaseHooks.account.create.after({ ...link, accountId: "mc-2" });
    expect(state.locals.pendingMcIdLink).toBeUndefined();
  });

  it("links nothing without a valid profile", async () => {
    expect(await readProfile()).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ ...profile, accounts: [{ uuid: "nope" }] }))
    );
    expect(await readProfile("token")).toBeNull();
    expect(state.locals.pendingMcIdProfile).toBeUndefined();
  });
});

// Better Auth's SvelteKit plugin only sees the cookies of the plugins before it.
it("sets cookies after every other plugin", () => {
  expect(options.plugins.at(-1)?.id).toBe("sveltekit-cookies");
});
