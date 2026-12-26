import { command, getRequestEvent, query } from "$app/server";
import { error } from "@sveltejs/kit";
import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { deleteAccountData, exportAccountData } from "#lib/server/account-data";
import { auth } from "#lib/server/auth";
import { db } from "#lib/server/db";
import { session as sessionTable } from "#lib/server/db/schema";

// Better Auth's default freshness requirement for destructive account changes.
const FRESH_FOR = 86_400_000;
const isFresh = (createdAt: Date) => Date.now() - new Date(createdAt).getTime() < FRESH_FOR;

async function requireSession() {
  const { request } = getRequestEvent();
  const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
  if (!session) error(401, "Sign in to manage your account.");
  return { ...session, headers: request.headers };
}

export const getSessions = query(async () => {
  const { session } = await requireSession();
  // Not `auth.api.listSessions`: it refuses sessions older than a day.
  const sessions = await db
    .select({
      id: sessionTable.id,
      userAgent: sessionTable.userAgent,
      ipAddress: sessionTable.ipAddress,
      createdAt: sessionTable.createdAt,
      expiresAt: sessionTable.expiresAt
    })
    .from(sessionTable)
    .where(and(eq(sessionTable.userId, session.userId), gt(sessionTable.expiresAt, new Date())))
    .orderBy(desc(sessionTable.createdAt));
  return sessions
    .map((item) => ({ ...item, current: item.id === session.id, fresh: isFresh(item.createdAt) }))
    .sort((a, b) => Number(b.current) - Number(a.current));
});

/** Signs out one session, or every session except the current one when no id is given. */
export const revokeSession = command(z.string().min(1).optional(), async (id) => {
  const { session, headers } = await requireSession();
  if (id === undefined) {
    await auth.api.revokeOtherSessions({ headers });
    return;
  }
  const [target] = await db
    .select({ token: sessionTable.token })
    .from(sessionTable)
    .where(and(eq(sessionTable.id, id), eq(sessionTable.userId, session.userId)));
  if (!target) error(404, "Session not found.");
  if (target.token === session.token) error(400, "Use the account menu to sign out of this session.");
  await auth.api.revokeSession({ headers, body: { token: target.token } });
});

export const setDeveloperMode = command(z.boolean(), async (developerMode) => {
  const { headers } = await requireSession();
  // Better Auth refreshes the cached session cookie, so later requests see the new value.
  await auth.api.updateUser({ headers, body: { developerMode } });
});

export const exportData = command(async () => {
  const { user } = await requireSession();
  return exportAccountData(user.id);
});

export const deleteAccount = command(z.literal("DELETE"), async () => {
  const { user, session, headers } = await requireSession();
  if (!isFresh(session.createdAt)) {
    error(403, "Sign out and sign in again before deleting your account.");
  }
  if (session.impersonatedBy) error(403, "You cannot delete an account while impersonating its owner.");
  await deleteAccountData(user.id);
  await auth.api.signOut({ headers });
});
