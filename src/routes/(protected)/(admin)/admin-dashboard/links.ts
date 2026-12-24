import { resolve } from "$app/paths";
import type { AuditEntry } from "#lib/server/admin";

export const userHref = (id: string) => resolve("/(protected)/(admin)/admin-dashboard/users/[id]", { id });
export const keyHref = (id: string) => resolve("/(protected)/(admin)/admin-dashboard/api-keys/[id]", { id });
export const postHref = (id: string) => resolve("/(protected)/(admin)/admin-dashboard/posts/[id]", { id });
export const accessRequestHref = (id: string) =>
  `${resolve("admin-dashboard/api-requests")}?request=${encodeURIComponent(id)}`;
export const rateLimitRequestHref = (id: string) =>
  `${resolve("admin-dashboard/rate-limits")}?request=${encodeURIComponent(id)}`;

export const commentHref = (id: string) => `${resolve("admin-dashboard/comments")}?request=${encodeURIComponent(id)}`;

/** Who or what an audit entry is about; `null` for banner entries from before their text was logged. */
export function auditTarget({ action, target, targetId, details }: AuditEntry) {
  if (target) return { label: target.name, href: userHref(target.id) };
  if (action.startsWith("post.")) {
    const label = typeof details?.title === "string" && details.title ? details.title : "Untitled post";
    return { label, href: targetId && action !== "post.delete" ? postHref(targetId) : null };
  }
  if (action.startsWith("banner."))
    return typeof details?.text === "string" ? { label: `“${details.text}”`, href: null } : null;
  return { label: "Deleted user", href: null };
}

/** The request or key the action was taken on. */
export function auditSubjectHref({ action, targetId }: AuditEntry) {
  if (!targetId || action === "api_key.delete") return null;
  if (action.startsWith("api_request.")) return accessRequestHref(targetId);
  if (action.startsWith("rate_limit.")) return rateLimitRequestHref(targetId);
  if (action.startsWith("comment.")) return commentHref(targetId);
  return action.startsWith("api_key.") ? keyHref(targetId) : null;
}

export const auditActor = ({ action, actor }: AuditEntry) =>
  actor?.name ?? (action === "user.ban_evasion" ? "Automatic" : "Deleted user");
