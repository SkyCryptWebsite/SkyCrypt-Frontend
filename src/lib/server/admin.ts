import { getRequestEvent } from "$app/server";
import { error } from "@sveltejs/kit";
import { and, desc, eq, gt, isNull, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { auth } from "#lib/server/auth";
import { db } from "#lib/server/db";
import { adminAuditLog, user } from "#lib/server/db/schema";
import type { AuditAction } from "#lib/shared/admin";
import { can, outranks, type Permissions } from "#lib/shared/roles";

/**
 * Loads a fresh session (bypassing the 5 minute cookie cache, so demotions apply immediately) and requires dashboard
 * access plus the given permissions.
 */
export async function requireStaff(permissions?: Permissions) {
  const { request } = getRequestEvent();
  const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
  if (!session) error(401, "Sign in to use the admin dashboard.");
  const { role } = session.user;
  if (!can(role, { dashboard: ["view"] })) error(403, "You don’t have access to the admin dashboard.");
  if (permissions && !can(role, permissions)) error(403, "Your role doesn’t allow this action.");
  return { staff: session.user, headers: request.headers };
}

/** Staff may only act on users of a lower rank, and never on themselves. */
export async function requireOutranks(staff: { id: string; role?: string | null }, targetUserId: string) {
  if (staff.id === targetUserId) error(403, "You can’t do this to your own account.");
  const [target] = await db.select({ role: user.role }).from(user).where(eq(user.id, targetUserId));
  if (!target) error(404, "User not found.");
  if (!outranks(staff, { id: targetUserId, role: target.role }))
    error(403, "You can only act on users below your rank.");
  return target;
}

/** SQL counterpart of `isBanned`. */
export const activeBan = (now: Date) =>
  and(eq(user.banned, true), or(isNull(user.banExpires), gt(user.banExpires, now)));

/** An `ilike` pattern matching `q` literally anywhere in the text. */
export const contains = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

const actor = alias(user, "actor");
const target = alias(user, "target");

/** Audit log entries, newest first. Callers check the `auditLog` permission. */
export const auditEntries = (where: SQL | undefined, limit: number, offset = 0) =>
  db
    .select({
      id: adminAuditLog.id,
      action: adminAuditLog.action,
      note: adminAuditLog.note,
      details: adminAuditLog.details,
      targetId: adminAuditLog.targetId,
      createdAt: adminAuditLog.createdAt,
      actor: { id: actor.id, name: actor.name, image: actor.image },
      target: { id: target.id, name: target.name }
    })
    .from(adminAuditLog)
    .leftJoin(actor, eq(actor.id, adminAuditLog.actorId))
    .leftJoin(target, eq(target.id, adminAuditLog.targetUserId))
    .where(where)
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(limit)
    .offset(offset);

export type AuditEntry = Awaited<ReturnType<typeof auditEntries>>[number];

type Executor = Pick<typeof db, "insert">;

export async function audit(
  executor: Executor,
  entry: {
    actorId: string;
    action: AuditAction;
    targetUserId?: string | null;
    targetId?: string | null;
    note?: string | null;
    details?: Record<string, unknown>;
  }
) {
  await executor.insert(adminAuditLog).values({ id: crypto.randomUUID(), ...entry, note: entry.note || null });
  getRequestEvent().locals.log.set({ admin: { action: entry.action, targetUserId: entry.targetUserId } });
}
