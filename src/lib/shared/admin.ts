import { z } from "zod";
import { roleLabels, STAFF_ROLES, type UserRole } from "#lib/shared/roles";

export const AUDIT_ACTIONS = {
  "api_request.approve": "Approved API access",
  "api_request.deny": "Denied API access",
  "rate_limit.approve": "Approved rate limit",
  "rate_limit.deny": "Denied rate limit",
  "api_key.disable": "Disabled API key",
  "api_key.enable": "Enabled API key",
  "api_key.rate_limit": "Set rate limit",
  "api_key.update": "Updated API key",
  "api_key.delete": "Deleted API key",
  "user.ban": "Banned user",
  "user.unban": "Unbanned user",
  "user.revoke_sessions": "Signed user out",
  "user.set_role": "Changed role",
  "user.update": "Updated user",
  "user.ban_evasion": "Banned for ban evasion",
  "comment.approve": "Approved comment",
  "comment.deny": "Denied comment",
  "comment.remove": "Removed comment",
  "post.create": "Created post",
  "post.publish": "Published post",
  "post.unpublish": "Unpublished post",
  "post.delete": "Deleted post",
  "banner.create": "Created banner",
  "banner.update": "Updated banner",
  "banner.delete": "Deleted banner"
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function auditDetail(action: AuditAction, details: Record<string, unknown> | null, createdAt: Date) {
  if (!details) return null;
  const role = (value: unknown) => roleLabels[value as UserRole] ?? String(value);
  switch (action) {
    case "user.set_role":
      return `${role(details.from)} → ${role(details.to)}`;
    case "user.ban":
      return BAN_DURATIONS[details.duration as keyof typeof BAN_DURATIONS]?.label ?? null;
    case "user.update":
      return `Developer mode ${details.developerMode ? "on" : "off"}`;
    case "post.publish": {
      const date = new Date(String(details.publishedAt));
      // "Publish now" gets its date moments before or after the entry itself.
      return date.getTime() - createdAt.getTime() > 60_000 ? `Scheduled for ${dateFormat.format(date)}` : null;
    }
    case "api_key.rate_limit":
      return `${Number(details.max).toLocaleString("en-US")} requests`;
    case "rate_limit.approve":
    case "rate_limit.deny":
      return `${Number(details.requestedMax).toLocaleString("en-US")} requests`;
    case "api_key.update":
      return `${details.name} · Scopes: ${Array.isArray(details.scopes) && details.scopes.length ? details.scopes.join(", ") : "none"}`;
    default:
      return null;
  }
}

/** Better Auth only clears an expired ban at the next sign-in, so the flag alone isn't enough. */
export const isBanned = (user: { banned: boolean | null; banExpires: Date | null }, now = new Date()) =>
  !!user.banned && (!user.banExpires || user.banExpires > now);

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** Shared list arguments; pages are 1-based to match the URL. */
export const listArgs = z.object({
  page: z.number().int().min(1).default(1),
  size: z
    .number()
    .int()
    .refine((size) => (PAGE_SIZES as readonly number[]).includes(size))
    .default(25),
  q: z.string().trim().max(100).default("")
});

export const reviewNote = z.string().trim().max(1000, "Keep the note under 1000 characters.").default("");

export const reviewSchema = z
  .object({
    id: z.string().min(1),
    decision: z.enum(["approve", "deny"]),
    note: reviewNote
  })
  .refine(({ decision, note }) => decision === "approve" || note.length > 0, {
    message: "Tell the user why, so they know what to change.",
    path: ["note"]
  });

export const USER_FILTERS = ["all", "staff", "banned", ...STAFF_ROLES] as const;

export const BAN_DURATIONS = {
  "1d": { label: "1 day", seconds: 86_400 },
  "7d": { label: "7 days", seconds: 7 * 86_400 },
  "30d": { label: "30 days", seconds: 30 * 86_400 },
  permanent: { label: "Permanent", seconds: null }
} as const;
