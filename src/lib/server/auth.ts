import { building, dev } from "$app/env";
import {
  ADDRESS_HEADER,
  BETTER_AUTH_SECRET,
  DISCORD_CLIENT_ID,
  DISCORD_CLIENT_SECRET,
  MC_ID_CLIENT_ID,
  MC_ID_CLIENT_SECRET,
  ORIGIN,
  PATREON_CLIENT_ID,
  PATREON_CLIENT_SECRET,
  TURNSTILE_SECRET_KEY
} from "$app/env/private";
import { getRequestEvent } from "$app/server";
import { apiKey } from "@better-auth/api-key";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { betterAuth } from "better-auth/minimal";
import { admin, captcha, genericOAuth, openAPI, patreon } from "better-auth/plugins";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { log } from "evlog";
import { db } from "#lib/server/db";
import { parseDiscordProfile, syncDiscordProfile } from "#lib/server/discord-profile";
import { fetchMcIdProfile, storeMinecraftAccounts, type McIdLink } from "#lib/server/minecraft-accounts";
import { DEFAULT_API_KEY_PERMISSIONS } from "#lib/shared/constants/developer";
import { ac, roles } from "#lib/shared/roles";

const BUILD_TIME_AUTH_SECRET = "build-time-placeholder-secret-for-sveltekit-build";

function getBetterAuthSecret() {
  if (BETTER_AUTH_SECRET) return BETTER_AUTH_SECRET;
  if (building) return BUILD_TIME_AUTH_SECRET;

  throw new Error("BETTER_AUTH_SECRET is required at runtime.");
}

if (!ORIGIN) throw new Error("ORIGIN is required.");

const mcIdOAuthConfig =
  MC_ID_CLIENT_ID && MC_ID_CLIENT_SECRET
    ? [
        {
          providerId: "mc-id",
          clientId: MC_ID_CLIENT_ID,
          clientSecret: MC_ID_CLIENT_SECRET,
          tokenEndpointAuth: { method: "client_secret_basic" as const },
          discoveryUrl: "https://mc-id.com/.well-known/openid-configuration",
          scopes: ["openid", "profile", "connections", "offline_access"],
          // Accounts live in userinfo; an ID token alone may omit them.
          getUserInfo: async ({ accessToken }: { accessToken?: string }) => {
            const profile = accessToken ? await fetchMcIdProfile(accessToken) : null;
            if (!profile) return null;
            getRequestEvent().locals.pendingMcIdProfile = profile;
            return { ...profile, name: profile.name ?? "", emailVerified: profile.email_verified ?? false };
          },
          pkce: true,
          disableSignUp: true
        }
      ]
    : [];

// Account hooks run after Better Auth has validated ownership and persisted the link.
async function queueMinecraftSync(link: McIdLink) {
  if (link.providerId !== "mc-id") return;
  const { locals } = getRequestEvent();
  if (locals.pendingMcIdProfile?.sub === link.accountId) locals.pendingMcIdLink = link;
}

export const auth = betterAuth({
  appName: "SkyCrypt",
  baseURL: ORIGIN,
  secret: getBetterAuthSecret(),
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: false },
  // The default logger prints session tokens when a query fails.
  logger: {
    log: (level, message, error) => log[level]({ action: "better_auth.log", message, error })
  },
  // Its spans only repeat what the request and database spans already say.
  experimental: { instrumentation: { enabled: false } },
  user: {
    additionalFields: {
      developerMode: { type: "boolean", defaultValue: false, required: false }
    }
  },
  account: {
    accountLinking: {
      trustedProviders: ["patreon", "mc-id"],
      allowDifferentEmails: true
    }
  },
  socialProviders: {
    discord: {
      clientId: DISCORD_CLIENT_ID,
      clientSecret: DISCORD_CLIENT_SECRET,
      disableDefaultScope: true,
      scope: ["identify"],
      prompt: "consent",
      overrideUserInfoOnSignIn: true,
      mapProfileToUser: (profile) => {
        const assets = parseDiscordProfile(profile);
        if (assets) getRequestEvent().locals.pendingDiscordProfile = assets;
        return {
          email: profile.id + "@discord.placeholder.invalid"
        };
      }
    }
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!ctx.request) return;
      // Keys are only issued after admin approval, so browsers may not create, re-enable or replace keys themselves.
      // Reads are blocked too: they return the key's metadata, which holds staff notes.
      if (["create", "update", "delete", "get", "list"].some((name) => ctx.path === `/api-key/${name}`)) {
        throw new APIError("FORBIDDEN", { message: "Request API access from the developer dashboard." });
      }
      // Admin endpoints check permissions but not staff rank, so staff act through the admin dashboard only.
      if (ctx.path.startsWith("/admin/")) {
        throw new APIError("FORBIDDEN", { message: "Use the admin dashboard." });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (!ctx.path.startsWith("/callback/")) return;
      const { locals } = getRequestEvent();
      const mcProfile = locals.pendingMcIdProfile;
      const mcLink = locals.pendingMcIdLink;
      delete locals.pendingMcIdProfile;
      delete locals.pendingMcIdLink;
      if (mcProfile && mcLink) {
        try {
          // The evasion check already ended the sessions; this drops the cookie too.
          if (await storeMinecraftAccounts(mcLink, mcProfile)) deleteSessionCookie(ctx);
        } catch (error) {
          log.error({ action: "auth.sync_minecraft_accounts", error });
        }
      }
      if (!ctx.context.newSession) return;
      const assets = locals.pendingDiscordProfile;
      delete locals.pendingDiscordProfile;
      if (!assets) return;

      try {
        await syncDiscordProfile(ctx.context.newSession.user.id, assets);
      } catch (error) {
        // Cosmetic data must not turn a successful sign-in into an error.
        log.error({ action: "auth.sync_discord_profile", error });
      }
    })
  },
  // Better Auth lifecycle database hooks
  databaseHooks: {
    account: {
      create: { after: queueMinecraftSync },
      update: { after: queueMinecraftSync }
    }
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // Cache duration in seconds
      strategy: "jwe"
    }
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: [(ADDRESS_HEADER || "x-forwarded-for").toLowerCase()]
    },
    useSecureCookies: !dev
  },
  plugins: [
    apiKey({
      defaultPrefix: "skycrypt_",
      enableMetadata: true,
      requireName: true,
      permissions: { defaultPermissions: DEFAULT_API_KEY_PERMISSIONS },
      // The Go backend enforces each key's rateLimitMax and timeWindow and writes requestCount back. Disabled here so
      // its verify calls don't count too; new keys still get these defaults, and createKey sets rateLimitEnabled.
      rateLimit: {
        enabled: false,
        maxRequests: 300,
        timeWindow: 1000 * 60 * 5 // 5 minutes
      },
      startingCharactersConfig: {
        charactersLength: 15
      }
    }),
    admin({ ac, roles }),
    genericOAuth({
      config: [
        ...mcIdOAuthConfig,
        patreon({
          clientId: PATREON_CLIENT_ID,
          clientSecret: PATREON_CLIENT_SECRET,
          pkce: true,
          disableSignUp: true,
          scopes: ["identity", "identity[email]"]
        })
      ]
    }),
    captcha({
      provider: "cloudflare-turnstile",
      secretKey: TURNSTILE_SECRET_KEY,
      endpoints: ["/sign-in/social"]
    }),
    ...(dev ? [openAPI()] : []),
    sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
  ]
});
