import type { Role } from "@/lib/security/roles";

export interface RoleChange {
  actorUid: string;
  targetUid: string;
  current: Role;
  /** True to make a moderator, false to remove the role */
  on: boolean;
  emailVerified: boolean;
}

/** Why a role change must not happen, or null. Admins are never changed from the app, so one stolen session cannot remove the others. */
export function roleChangeIssue(change: RoleChange): string | null {
  if (change.targetUid === change.actorUid) return "You cannot change your own role.";
  if (change.current === "admin") return "Admins are managed with the role script.";
  if (change.on && !change.emailVerified) return "That account has not verified its email yet.";
  return null;
}

export type StaffRole = "moderator" | "admin";

/** Reads the stored public tag. Anything unexpected shows no tag. */
export function staffRole(value: unknown): StaffRole | null {
  return value === "moderator" || value === "admin" ? value : null;
}

/** The account's other claims stay as they are. Only `role` changes. */
export function nextClaims(
  existing: Record<string, unknown> | undefined,
  role: Role,
): Record<string, unknown> {
  const claims = { ...(existing ?? {}) };
  delete claims.role;
  if (role !== "user") claims.role = role;
  return claims;
}
