import { createHash } from "node:crypto";
import { command, form, query, requested } from "$app/server";
import { error, invalid } from "@sveltejs/kit";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { audit, auditEntries, contains, requireOutranks, requireStaff } from "#lib/server/admin";
import { closeKeyRequests, reopenKeyRequests, undecided } from "#lib/server/api-access";
import { getEffectiveStatus } from "#lib/server/api-key-requests";
import { auth } from "#lib/server/auth";
import { db } from "#lib/server/db";
import { adminAuditLog, apikey, apiKeyRequest, rateLimitRequest, user } from "#lib/server/db/schema";
import { isBanned, listArgs, reviewNote } from "#lib/shared/admin";
import { API_KEY_SCOPES, STAFF_LIMIT_REASON, type ApiKeyScope } from "#lib/shared/constants/developer";
import { can, outranks } from "#lib/shared/roles";
import { getOverview } from "../admin.remote";

export const listApiKeys = query(
  listArgs.extend({ state: z.enum(["all", "enabled", "disabled"]).default("all") }),
  async ({ page, size, q, state }) => {
    const { staff } = await requireStaff({ user: ["list"] });
    const filters: (SQL | undefined)[] = [
      state === "all" ? undefined : eq(apikey.enabled, state === "enabled"),
      q
        ? or(ilike(user.name, contains(q)), ilike(apikey.start, contains(q)), ilike(apiKeyRequest.name, contains(q)))
        : undefined
    ];
    const where = and(...filters);
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: apikey.id,
          start: apikey.start,
          enabled: apikey.enabled,
          rateLimitMax: apikey.rateLimitMax,
          rateLimitTimeWindow: apikey.rateLimitTimeWindow,
          requestCount: apikey.requestCount,
          lastRequest: apikey.lastRequest,
          createdAt: apikey.createdAt,
          projectName: apiKeyRequest.name,
          requestStatus: apiKeyRequest.status,
          user: { id: user.id, name: user.name, image: user.image, role: user.role }
        })
        .from(apikey)
        .innerJoin(user, eq(user.id, apikey.referenceId))
        .leftJoin(apiKeyRequest, eq(apiKeyRequest.apiKeyId, apikey.id))
        .where(where)
        .orderBy(desc(apikey.createdAt))
        .limit(size)
        .offset((page - 1) * size),
      db
        .select({ total: count() })
        .from(apikey)
        .innerJoin(user, eq(user.id, apikey.referenceId))
        .leftJoin(apiKeyRequest, eq(apiKeyRequest.apiKeyId, apikey.id))
        .where(where)
    ]);
    return {
      total,
      rows: rows.map((row) => ({
        ...row,
        manageable: can(staff.role, { apiKey: ["manage"] }) && outranks(staff, row.user),
        // Once the owner has moved on to a new request, re-enabling would hand out a second key.
        canEnable: row.requestStatus === "approved"
      }))
    };
  }
);

async function getManagedKey(id: string) {
  const { staff } = await requireStaff({ apiKey: ["manage"] });
  const [key] = await db
    .select({
      ownerId: apikey.referenceId,
      name: apikey.name,
      enabled: apikey.enabled,
      permissions: apikey.permissions,
      metadata: apikey.metadata,
      requestId: apiKeyRequest.id,
      requestStatus: apiKeyRequest.status
    })
    .from(apikey)
    .leftJoin(apiKeyRequest, eq(apiKeyRequest.apiKeyId, apikey.id))
    .where(eq(apikey.id, id));
  if (!key) error(404, "API key not found.");
  await requireOutranks(staff, key.ownerId);
  return { staff, key };
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Regenerating takes the same locks. The owner goes first, as in bans and reviews, or those could deadlock with this.
async function lockKey(
  tx: Transaction,
  { id, requestId, ownerId }: { id: string; requestId: string | null; ownerId: string }
) {
  const [owner] = await tx
    .select({ banned: user.banned, banExpires: user.banExpires })
    .from(user)
    .where(eq(user.id, ownerId))
    .for("no key update");
  if (requestId)
    await tx.select({ id: apiKeyRequest.id }).from(apiKeyRequest).where(eq(apiKeyRequest.id, requestId)).for("update");
  const [key] = await tx.select({ id: apikey.id }).from(apikey).where(eq(apikey.id, id)).for("update");
  if (!owner || !key) error(409, "The owner just replaced this key. Go back to the list to find the new one.");
  return owner;
}

async function assertApproved(tx: Transaction, requestId: string | null) {
  const [request] = requestId
    ? await tx.select({ status: apiKeyRequest.status }).from(apiKeyRequest).where(eq(apiKeyRequest.id, requestId))
    : [];
  // A disabled key revokes its approval; once the owner has moved on, re-enabling would hand out a second key.
  if (request?.status !== "approved")
    error(409, "This key’s access request is no longer approved, so it can’t be re-enabled.");
}

export const setApiKeyEnabled = command(
  z.object({ id: z.string().min(1), enabled: z.boolean(), note: reviewNote }),
  async ({ id, enabled, note }) => {
    const { staff, key } = await getManagedKey(id);
    await db.transaction(async (tx) => {
      const owner = await lockKey(tx, { ...key, id });
      if (enabled) {
        if (isBanned(owner)) error(409, "The owner is banned. Unban them before enabling this key.");
        await assertApproved(tx, key.requestId);
      }
      await tx.update(apikey).set({ enabled }).where(eq(apikey.id, id));
      await (enabled ? reopenKeyRequests(tx, key.requestId) : closeKeyRequests(tx, key.requestId, staff.id));
      await audit(tx, {
        actorId: staff.id,
        action: enabled ? "api_key.enable" : "api_key.disable",
        targetUserId: key.ownerId,
        targetId: id,
        note
      });
    });
    await Promise.all([
      requested(listApiKeys, 1).refreshAll(),
      requested(getApiKeyDetail, 1).refreshAll(),
      getOverview().refresh()
    ]);
  }
);

export const setApiKeyRateLimit = command(
  z.object({ id: z.string().min(1), max: z.number().int().min(1).max(1_000_000), note: reviewNote }),
  async ({ id, max, note }) => {
    const { staff, key } = await getManagedKey(id);
    await db.transaction(async (tx) => {
      await lockKey(tx, { ...key, id });
      await tx.update(apikey).set({ rateLimitMax: max }).where(eq(apikey.id, id));
      if (key.requestId) {
        // Recorded as an approved increase so regenerated keys keep the new limit. The note is staff-only, and
        // `reviewNote` is shown to the owner.
        const decision = {
          requestedMax: max,
          status: "approved",
          reviewNote: null,
          reviewedBy: staff.id,
          reviewedAt: new Date()
        } as const;
        // Answers an open request too; approving it later would overwrite the limit set here.
        const [answered] = await tx
          .update(rateLimitRequest)
          .set(decision)
          .where(and(eq(rateLimitRequest.apiKeyRequestId, key.requestId), undecided))
          .returning({ id: rateLimitRequest.id });
        if (!answered) {
          await tx.insert(rateLimitRequest).values({
            id: crypto.randomUUID(),
            userId: key.ownerId,
            apiKeyRequestId: key.requestId,
            reason: STAFF_LIMIT_REASON,
            ...decision
          });
        }
      }
      await audit(tx, {
        actorId: staff.id,
        action: "api_key.rate_limit",
        targetUserId: key.ownerId,
        targetId: id,
        note,
        details: { max }
      });
    });
    await Promise.all([
      requested(listApiKeys, 1).refreshAll(),
      requested(getApiKeyDetail, 1).refreshAll(),
      getOverview().refresh()
    ]);
  }
);

// Better Auth stores JSON fields as text.
function parseJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

const asObject = (value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** What staff can edit, to notice changes in between. `updatedAt` won't do, as using a key may change it too. */
const editRevision = (key: { name: string | null; permissions: string | null; metadata: string | null }) =>
  createHash("sha256")
    .update(JSON.stringify([key.name, key.permissions, key.metadata]))
    .digest("hex");

export const getApiKeyDetail = query(z.string().min(1), async (id) => {
  const { staff } = await requireStaff({ user: ["list"] });
  const [row] = await db
    .select({
      key: apikey,
      owner: { id: user.id, name: user.name, image: user.image, role: user.role },
      request: {
        id: apiKeyRequest.id,
        name: apiKeyRequest.name,
        useCase: apiKeyRequest.useCase,
        url: apiKeyRequest.url,
        description: apiKeyRequest.description,
        status: apiKeyRequest.status
      }
    })
    .from(apikey)
    .innerJoin(user, eq(user.id, apikey.referenceId))
    .leftJoin(apiKeyRequest, eq(apiKeyRequest.apiKeyId, apikey.id))
    .where(eq(apikey.id, id));
  if (!row) error(404, "API key not found.");
  const { key, owner, request } = row;
  const { requestId: _, ...metadata } = asObject(parseJson(key.metadata));
  const scopes = asObject(parseJson(key.permissions)).api;
  const history = can(staff.role, { auditLog: ["list"] })
    ? await auditEntries(eq(adminAuditLog.targetId, id), 20)
    : null;
  return {
    key: {
      id: key.id,
      name: key.name,
      start: key.start,
      enabled: !!key.enabled,
      rateLimitEnabled: !!key.rateLimitEnabled,
      rateLimitMax: key.rateLimitMax,
      rateLimitTimeWindow: key.rateLimitTimeWindow,
      requestCount: key.requestCount ?? 0,
      lastRequest: key.lastRequest,
      expiresAt: key.expiresAt,
      createdAt: key.createdAt,
      scopes: Array.isArray(scopes) ? scopes.filter((scope): scope is ApiKeyScope => scope in API_KEY_SCOPES) : [],
      metadata,
      revision: editRevision(key)
    },
    owner,
    request: request && { ...request, status: getEffectiveStatus(request.status, !!key.enabled) },
    history,
    manageable: can(staff.role, { apiKey: ["manage"] }) && outranks(staff, owner),
    canEnable: request?.status === "approved"
  };
});

const scopeValues = Object.keys(API_KEY_SCOPES) as [ApiKeyScope, ...ApiKeyScope[]];

export const updateApiKey = form(
  z.object({
    id: z.string().min(1),
    name: z.string().trim().min(3, "Use at least 3 characters.").max(32, "Keep the name under 32 characters."),
    scopes: z.array(z.enum(scopeValues)).default([]),
    metadata: z.string().trim().max(5000, "Keep the metadata under 5000 characters.").default(""),
    note: reviewNote,
    revision: z.string()
  }),
  async ({ id, name, scopes, metadata, note, revision }, issue) => {
    const { staff, key } = await getManagedKey(id);
    if (editRevision(key) !== revision)
      invalid("Someone else changed this key while you were editing it. Press Cancel and open it again.");
    let extra: Record<string, unknown> = {};
    if (metadata) {
      try {
        extra = JSON.parse(metadata);
      } catch {
        invalid(issue.metadata("Enter valid JSON."));
      }
      if (!extra || typeof extra !== "object" || Array.isArray(extra)) invalid(issue.metadata("Enter a JSON object."));
    }
    // The request link is how regenerated keys keep their settings, so staff can't edit or remove it.
    const { requestId } = asObject(parseJson(key.metadata));
    if (key.requestId) {
      // Before the key itself: regenerating checks these scopes again when it swaps the key.
      const [current] = await db
        .update(apiKeyRequest)
        .set({ scopes })
        .where(and(eq(apiKeyRequest.id, key.requestId), eq(apiKeyRequest.apiKeyId, id)))
        .returning({ id: apiKeyRequest.id });
      if (!current) invalid("The owner just replaced this key. Go back to the list to find the new one.");
    }
    await auth.api.updateApiKey({
      body: {
        keyId: id,
        userId: key.ownerId,
        name,
        permissions: { api: scopes },
        metadata: { ...extra, ...(requestId ? { requestId } : {}) }
      }
    });
    await audit(db, {
      actorId: staff.id,
      action: "api_key.update",
      targetUserId: key.ownerId,
      targetId: id,
      note,
      details: { name, scopes }
    });
    await Promise.all([getApiKeyDetail(id).refresh(), requested(listApiKeys, 1).refreshAll()]);
  }
);

export const deleteApiKey = command(z.object({ id: z.string().min(1), note: reviewNote }), async ({ id, note }) => {
  const { staff, key } = await getManagedKey(id);
  await db.transaction(async (tx) => {
    await lockKey(tx, { ...key, id });
    // Revoking the request too, so the owner has to request access again instead of generating a fresh key.
    if (key.requestId && key.requestStatus === "approved") {
      await tx.update(apiKeyRequest).set({ status: "revoked" }).where(eq(apiKeyRequest.id, key.requestId));
    }
    await closeKeyRequests(tx, key.requestId, staff.id);
    await tx.delete(apikey).where(eq(apikey.id, id));
    await audit(tx, { actorId: staff.id, action: "api_key.delete", targetUserId: key.ownerId, targetId: id, note });
  });
  await Promise.all([requested(listApiKeys, 1).refreshAll(), getOverview().refresh()]);
});
