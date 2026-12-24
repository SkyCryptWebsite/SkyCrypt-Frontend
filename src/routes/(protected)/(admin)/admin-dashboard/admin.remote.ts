import { query } from "$app/server";
import { asc, count, eq, inArray, sql } from "drizzle-orm";
import { activeBan, auditEntries, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { apikey, apiKeyRequest, comment, rateLimitRequest, user } from "#lib/server/db/schema";
import { can, primaryRole, reviewBlockReason, STAFF_ROLES } from "#lib/shared/roles";

/** What the signed-in staff member may do. The UI hides controls with it; the server checks again. */
export const getStaffContext = query(async () => {
  const { staff } = await requireStaff();
  const { role } = staff;
  return {
    user: { id: staff.id, name: staff.name, image: staff.image, role: primaryRole(role) },
    permissions: {
      reviewRequests: can(role, { apiAccess: ["review"] }),
      moderateComments: can(role, { comments: ["moderate"] }),
      manageKeys: can(role, { apiKey: ["manage"] }),
      revokeSessions: can(role, { session: ["revoke"] }),
      banUsers: can(role, { user: ["ban"] }),
      editUsers: can(role, { user: ["update"] }),
      setRoles: can(role, { user: ["set-role"] }),
      viewAuditLog: can(role, { auditLog: ["list"] }),
      manageContent: can(role, { content: ["manage"] })
    }
  };
});

export const getOverview = query(async () => {
  const { staff } = await requireStaff();
  const pending = (table: typeof apiKeyRequest | typeof rateLimitRequest | typeof comment) =>
    db
      .select({ createdAt: table.createdAt, owner: { id: user.id, role: user.role } })
      .from(table)
      .innerJoin(user, eq(user.id, table.userId))
      .where(eq(table.status, "pending"))
      .orderBy(asc(table.createdAt));
  const now = new Date();
  const [[users], requests, rateLimits, comments, [keys], recent] = await Promise.all([
    db
      .select({
        total: count(),
        banned: sql`count(*) filter (where ${activeBan(now)})`.mapWith(Number),
        staff: sql`count(*) filter (where ${inArray(user.role, [...STAFF_ROLES])})`.mapWith(Number)
      })
      .from(user),
    pending(apiKeyRequest),
    pending(rateLimitRequest),
    pending(comment),
    db.select({ active: sql`count(*) filter (where ${apikey.enabled})`.mapWith(Number), total: count() }).from(apikey),
    can(staff.role, { auditLog: ["list"] }) ? auditEntries(undefined, 8) : null
  ]);
  // Counts only what this staff member can act on, so a queue they cleared doesn't keep asking for attention.
  const queue = (rows: typeof requests, kind?: "comment") => {
    const reviewable = rows.filter(({ owner }) => !reviewBlockReason(staff, owner, kind));
    return { total: rows.length, reviewable: reviewable.length, oldest: reviewable[0]?.createdAt ?? null };
  };
  return {
    users,
    apiRequests: queue(requests),
    rateLimits: queue(rateLimits),
    comments: queue(comments, "comment"),
    keys,
    recent
  };
});
