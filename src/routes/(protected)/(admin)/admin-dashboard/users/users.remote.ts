import { command, form, query } from "$app/server";
import { error, invalid } from "@sveltejs/kit";
import { and, asc, count, desc, eq, ilike, inArray, like } from "drizzle-orm";
import { z } from "zod";
import { activeBan, audit, auditEntries, contains, requireOutranks, requireStaff } from "#lib/server/admin";
import { revokeApiAccess } from "#lib/server/api-access";
import { getEffectiveStatus } from "#lib/server/api-key-requests";
import { auth } from "#lib/server/auth";
import { db } from "#lib/server/db";
import {
  account,
  adminAuditLog,
  apikey,
  apiKeyRequest,
  rateLimitRequest,
  session,
  user as userTable
} from "#lib/server/db/schema";
import { getStoredMinecraftAccounts } from "#lib/server/minecraft-accounts";
import { getStoredPatreonMembership } from "#lib/server/patreon";
import { BAN_DURATIONS, isBanned, listArgs, reviewNote, USER_FILTERS } from "#lib/shared/admin";
import { can, outranks, primaryRole, roleRank, STAFF_ROLES, UserRole } from "#lib/shared/roles";
import { getOverview } from "../admin.remote";

const discordId = (email: string) => email.split("@")[0];

function filterWhere(filter: (typeof USER_FILTERS)[number]) {
  if (filter === "all") return undefined;
  if (filter === "banned") return activeBan(new Date());
  if (filter === "staff") return inArray(userTable.role, [...STAFF_ROLES]);
  return eq(userTable.role, filter);
}

export const listUsers = query(
  listArgs.extend({
    filter: z.enum(USER_FILTERS).default("all"),
    sort: z.enum(["createdAt", "name"]).default("createdAt"),
    dir: z.enum(["asc", "desc"]).default("desc")
  }),
  async ({ page, size, q, filter, sort, dir }) => {
    await requireStaff({ user: ["list"] });
    // Discord sign-ins store `<discord id>@discord.placeholder.invalid` as the email.
    const matches = /^\d{5,}$/.test(q) ? like(userTable.email, `${q}%`) : ilike(userTable.name, contains(q));
    const where = and(filterWhere(filter), q ? matches : undefined);
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(userTable)
        .where(where)
        .orderBy((dir === "asc" ? asc : desc)(userTable[sort]), asc(userTable.id))
        .limit(size)
        .offset((page - 1) * size),
      db.select({ total: count() }).from(userTable).where(where)
    ]);
    return {
      total,
      rows: rows.map((user) => ({
        id: user.id,
        name: user.name,
        image: user.image,
        discordId: discordId(user.email),
        role: primaryRole(user.role),
        banned: isBanned(user),
        banExpires: user.banExpires,
        createdAt: user.createdAt
      }))
    };
  }
);

export const getUserDetail = query(z.string().min(1), async (id) => {
  const { staff, headers } = await requireStaff({ user: ["get"] });
  const [target] = await db.select().from(userTable).where(eq(userTable.id, id));
  if (!target) error(404, "User not found.");
  const [accounts, minecraft, membership, sessions, requests, rateLimits, history] = await Promise.all([
    db
      .select({ providerId: account.providerId, accountId: account.accountId, createdAt: account.createdAt })
      .from(account)
      .where(eq(account.userId, id)),
    getStoredMinecraftAccounts(id),
    getStoredPatreonMembership(id),
    auth.api.listUserSessions({ headers, body: { userId: id } }),
    db
      .select({
        id: apiKeyRequest.id,
        name: apiKeyRequest.name,
        status: apiKeyRequest.status,
        createdAt: apiKeyRequest.createdAt,
        keyId: apikey.id,
        keyStart: apikey.start,
        keyEnabled: apikey.enabled
      })
      .from(apiKeyRequest)
      .leftJoin(apikey, eq(apikey.id, apiKeyRequest.apiKeyId))
      .where(eq(apiKeyRequest.userId, id))
      .orderBy(desc(apiKeyRequest.createdAt)),
    db
      .select({
        id: rateLimitRequest.id,
        requestedMax: rateLimitRequest.requestedMax,
        status: rateLimitRequest.status,
        createdAt: rateLimitRequest.createdAt
      })
      .from(rateLimitRequest)
      .where(eq(rateLimitRequest.userId, id))
      .orderBy(desc(rateLimitRequest.createdAt)),
    can(staff.role, { auditLog: ["list"] }) ? auditEntries(eq(adminAuditLog.targetUserId, id), 20) : null
  ]);
  return {
    user: {
      id: target.id,
      name: target.name,
      image: target.image,
      discordId: discordId(target.email),
      role: primaryRole(target.role),
      banned: isBanned(target),
      banReason: target.banReason,
      banExpires: target.banExpires,
      developerMode: !!target.developerMode,
      createdAt: target.createdAt
    },
    outranked: outranks(staff, target),
    accounts,
    minecraft,
    membership,
    sessions: sessions.sessions.map(({ id, userAgent, createdAt, expiresAt }) => ({
      id,
      userAgent,
      createdAt,
      expiresAt
    })),
    requests: requests.map((request) => ({
      ...request,
      status: getEffectiveStatus(request.status, request.keyEnabled ?? undefined)
    })),
    rateLimits,
    history
  };
});

// Not through Better Auth's admin API, which commits by itself: no change may go through without its audit entry.
export const banUser = form(
  z.object({
    userId: z.string().min(1),
    reason: z.string().trim().min(3, "Give a reason (at least 3 characters).").max(500),
    duration: z.enum(Object.keys(BAN_DURATIONS) as [keyof typeof BAN_DURATIONS], "Choose a ban duration.")
  }),
  async ({ userId, reason, duration }) => {
    const { staff } = await requireStaff({ user: ["ban"] });
    await requireOutranks(staff, userId);
    const { seconds } = BAN_DURATIONS[duration];
    await db.transaction(async (tx) => {
      const [target] = await tx.select().from(userTable).where(eq(userTable.id, userId)).for("no key update");
      if (target && isBanned(target)) invalid("Someone already banned this user. Reload the page to see why.");
      await tx
        .update(userTable)
        .set({ banned: true, banReason: reason, banExpires: seconds ? new Date(Date.now() + seconds * 1000) : null })
        .where(eq(userTable.id, userId));
      await tx.delete(session).where(eq(session.userId, userId));
      // Disabled keys count as revoked access, so after an unban the user requests API access again.
      const disabledKeys = await revokeApiAccess(tx, userId, staff.id);
      await audit(tx, {
        actorId: staff.id,
        action: "user.ban",
        targetUserId: userId,
        note: reason,
        details: { duration, disabledKeys }
      });
    });
    await Promise.all([getUserDetail(userId).refresh(), getOverview().refresh()]);
  }
);

export const unbanUser = command(
  z.object({ userId: z.string().min(1), note: reviewNote }),
  async ({ userId, note }) => {
    const { staff } = await requireStaff({ user: ["ban"] });
    await requireOutranks(staff, userId);
    await db.transaction(async (tx) => {
      await tx
        .update(userTable)
        .set({ banned: false, banReason: null, banExpires: null })
        .where(eq(userTable.id, userId));
      await audit(tx, { actorId: staff.id, action: "user.unban", targetUserId: userId, note });
    });
    await getUserDetail(userId).refresh();
  }
);

export const revokeUserSessions = command(z.string().min(1), async (userId) => {
  const { staff } = await requireStaff({ session: ["revoke"] });
  await requireOutranks(staff, userId);
  await db.transaction(async (tx) => {
    await tx.delete(session).where(eq(session.userId, userId));
    await audit(tx, { actorId: staff.id, action: "user.revoke_sessions", targetUserId: userId });
  });
  await getUserDetail(userId).refresh();
});

export const setUserRole = form(
  z.object({
    userId: z.string().min(1),
    role: z.enum(Object.values(UserRole), "Choose a role.")
  }),
  async ({ userId, role }, issue) => {
    const { staff } = await requireStaff({ user: ["set-role"] });
    const target = await requireOutranks(staff, userId);
    // Nobody can hand out a rank equal to their own, so new admins are added directly in the database.
    if (roleRank(role) >= roleRank(staff.role)) invalid(issue.role("You can only assign roles below your own."));
    await db.transaction(async (tx) => {
      await tx.update(userTable).set({ role }).where(eq(userTable.id, userId));
      await audit(tx, {
        actorId: staff.id,
        action: "user.set_role",
        targetUserId: userId,
        details: { from: primaryRole(target.role), to: role }
      });
    });
    await getUserDetail(userId).refresh();
  }
);

export const setDeveloperMode = command(
  z.object({ userId: z.string().min(1), enabled: z.boolean() }),
  async ({ userId, enabled }) => {
    const { staff } = await requireStaff({ user: ["update"] });
    await requireOutranks(staff, userId);
    await db.transaction(async (tx) => {
      await tx.update(userTable).set({ developerMode: enabled }).where(eq(userTable.id, userId));
      await audit(tx, {
        actorId: staff.id,
        action: "user.update",
        targetUserId: userId,
        details: { developerMode: enabled }
      });
    });
    await getUserDetail(userId).refresh();
  }
);
