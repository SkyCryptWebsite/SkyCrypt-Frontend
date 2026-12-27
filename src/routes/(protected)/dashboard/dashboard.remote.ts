import { command, getRequestEvent, query } from "$app/server";
import { getPerks } from "$routes/(protected)/dashboard/donator-perks/perks.remote";
import { error } from "@sveltejs/kit";
import { log } from "evlog";
import { auth } from "#lib/server/auth";
import { getDiscordProfile } from "#lib/server/discord-profile";
import {
  getPatreonVerificationRetryAt,
  getStoredPatreonMembership,
  PatreonVerificationError,
  verifyPatreonMembership
} from "#lib/server/patreon";
import { can } from "#lib/shared/roles";

export const getDashboard = query(async () => {
  const { locals, request } = getRequestEvent();
  if (!locals.user) error(401, "Sign in to view your dashboard.");

  const [accounts, membership, verificationRetryAt, discord] = await Promise.all([
    auth.api.listUserAccounts({ headers: request.headers }),
    getStoredPatreonMembership(locals.user.id),
    getPatreonVerificationRetryAt(locals.user.id),
    getDiscordProfile(locals.user.id)
  ]);
  const { id, name, image, developerMode, role } = locals.user;

  return {
    user: {
      id,
      name,
      image,
      developerMode: developerMode ?? false,
      staff: can(role, { dashboard: ["view"] })
    },
    providers: accounts.map(({ providerId }) => providerId),
    membership,
    verificationRetryAt,
    discord
  };
});

export const verifyMembership = command(async () => {
  const { locals } = getRequestEvent();
  if (!locals.user) error(401, "Sign in before verifying Patreon membership.");

  try {
    await verifyPatreonMembership(locals.user.id);
  } catch (cause) {
    if (!(cause instanceof PatreonVerificationError)) throw cause;
    const { code, message } = cause;
    const expected = ["rate_limited", "already_claimed", "not_linked", "not_a_member"].includes(code);
    log[expected ? "warn" : "error"]({
      action: "patreon.verify_failed",
      code,
      userId: locals.user.id,
      error: cause
    });
    error({ rate_limited: 429, already_claimed: 409 }[code as string] ?? 400, message);
  }

  await getDashboard().refresh();
  await getPerks().refresh();
});
