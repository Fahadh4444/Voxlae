import { sql } from "drizzle-orm";
import { db } from "@/db";
import { signAccessToken, type Role } from "./jwt";
import { rotateRefreshToken } from "./refresh-token";

/**
 * Role switching. Ports `RoleService.switchActiveRole` **and fixes Security #2**.
 *
 * The Java updates `active_role` in the database and returns `{success, message, activeRole,
 * previousRole}` — **no new token**. The caller's JWT still carries the old `activeRole` claim.
 *
 * That was harmless while nothing authorized on the claim. It is not harmless now: `requireRole`
 * checks `activeRole`, so after switching away from a role a user keeps that role's access for the
 * remaining lifetime of their access token (up to 15 minutes). Switching *to* a role they hold is
 * the benign direction; switching *away* — the case where someone drops a privileged role — is the
 * one that matters.
 *
 * So the switch now issues a fresh access token carrying the new `activeRole`, and rotates the
 * refresh token with it, so the old pair cannot be replayed to recover the previous role.
 *
 * **What this does not do, precisely.** The previously-issued access token is a signed JWT and
 * cannot be revoked — it keeps working until it expires. Verified: after switching away from
 * INFLUENCER the new token gets 403 on an INFLUENCER endpoint while the old one still gets 200.
 * What the fix guarantees is that the caller immediately *holds* a correct token and that the old
 * refresh token is dead, so the stale role cannot be extended beyond the access-token TTL
 * (`JWT_ACCESS_TOKEN_EXPIRATION_MS`, currently 15 minutes).
 *
 * Closing that window entirely needs either much shorter access tokens or a server-side
 * revocation list — a real tradeoff, not an oversight, and worth deciding deliberately rather than
 * assuming this fix covers it.
 */

export interface SwitchRoleResult {
  success: true;
  message: string;
  activeRole: Role;
  previousRole: Role | null;
  /** New tokens — the frontend must replace both. */
  accessToken: string;
  refreshToken: string;
}

export class RoleNotAssignedError extends Error {
  constructor(role: string) {
    super(`You do not have the ${role} role`);
    this.name = "RoleNotAssignedError";
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("User not found");
    this.name = "UserNotFoundError";
  }
}

export async function switchActiveRole(
  userId: number,
  role: Role,
  currentRefreshToken: string,
): Promise<SwitchRoleResult> {
  if (role !== "INFLUENCER") throw new InvalidRoleError("Additional account roles are no longer available.");
  const users = await db.execute<{ email: string; active_role: string | null }>(sql`
    SELECT email, active_role FROM users WHERE user_id = ${userId}
  `);
  const user = users[0];
  if (!user) throw new UserNotFoundError();

  // The user must actually hold the role. Checked against user_roles, not the request.
  const held = await db.execute<{ role: string }>(sql`
    SELECT role FROM user_roles WHERE user_id = ${userId}
  `);
  const heldRoles = held.map((r) => r.role as Role);
  if (!heldRoles.includes(role)) throw new RoleNotAssignedError(role);

  const previousRole = (user.active_role as Role | null) ?? null;

  /**
   * Rotate the refresh token **before** flipping the role.
   *
   * If rotation fails (already used, revoked, expired) the switch must not happen at all —
   * otherwise the database says one role while the caller still holds a token for the other, which
   * is precisely the split-brain this fix exists to remove.
   */
  const rotated = await rotateRefreshToken(currentRefreshToken);
  if (rotated.userId !== userId) {
    // The refresh token belongs to someone else. Refuse rather than mint a token for this user.
    throw new UserNotFoundError();
  }

  await db.execute(sql`
    UPDATE users SET active_role = ${role} WHERE user_id = ${userId}
  `);

  const accessToken = await signAccessToken({
    userId,
    email: user.email,
    roles: ["INFLUENCER"],
    activeRole: role,
  });

  return {
    success: true,
    message: `Switched to ${role}`,
    activeRole: role,
    previousRole,
    accessToken,
    refreshToken: rotated.token,
  };
}

// ==================== ROLE ASSIGNMENT ====================

export interface UserRoleDto {
  role: Role;
  status: string;
  verificationStatus: string;
}

export class InvalidRoleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidRoleError";
  }
}

/** Assign the single workspace role, preserving completed setup and legacy profile data. */
export async function ensureCreatorRole(userId: number): Promise<UserRoleDto> {
  return db.transaction(async (tx) => {
    const rows = await tx.execute<{
      user_id: number; active_role: string | null; status: string | null; verification_status: string | null;
    }>(sql`
      SELECT u.user_id, u.active_role, ur.status, ur.verification_status
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.user_id AND ur.role = 'INFLUENCER'
      WHERE u.user_id = ${userId}
      FOR UPDATE OF u
    `);
    const user = rows[0];
    if (!user) throw new UserNotFoundError();
    if (!user.status) {
      await tx.execute(sql`
        INSERT INTO user_roles (user_id, role, status, verification_status)
        VALUES (${userId}, 'INFLUENCER', 'INCOMPLETE', 'VERIFIED')
        ON CONFLICT (user_id, role) DO NOTHING
      `);
    }
    if (user.active_role !== "INFLUENCER") {
      await tx.execute(sql`UPDATE users SET active_role = 'INFLUENCER' WHERE user_id = ${userId}`);
    }
    return {
      role: "INFLUENCER",
      status: user.status ?? "INCOMPLETE",
      verificationStatus: user.verification_status ?? "VERIFIED",
    };
  });
}

export async function getUserRoles(userId: number): Promise<UserRoleDto[]> {
  return [await ensureCreatorRole(userId)];
}

export async function getActiveRole(userId: number): Promise<Role> {
  return (await ensureCreatorRole(userId)).role;
}

export async function getActiveRoleStatus(userId: number): Promise<UserRoleDto> {
  return ensureCreatorRole(userId);
}

/** Kept for older clients; accounts can only acquire the creator workspace. */
export async function addRole(userId: number, role: Role): Promise<UserRoleDto> {
  if (role !== "INFLUENCER") throw new InvalidRoleError("Additional account roles are no longer available.");
  return ensureCreatorRole(userId);
}

/** Update the editable profile fields. Currently just the display name. */
export async function updateDisplayName(
  userId: number,
  name: string,
): Promise<boolean> {
  const rows = await db.execute<{ [key: string]: unknown; user_id: number }>(sql`
    UPDATE users SET name = ${name.trim()} WHERE user_id = ${userId}
    RETURNING user_id
  `);
  return rows.length > 0;
}

/**
 * Flip a role from INCOMPLETE to ACTIVE. Ports `RoleService.activateRole`.
 *
 * This is the gate the frontend setup wizard opens. Conditioning the update on the row existing
 * (rather than upserting) is what keeps it from activating a role the user was never assigned.
 */
export async function activateRole(userId: number, role: Role): Promise<void> {
  const rows = await db.execute<{ [key: string]: unknown; id: number }>(sql`
    UPDATE user_roles SET status = 'ACTIVE'
    WHERE user_id = ${userId} AND role = ${role}
    RETURNING id
  `);
  if (rows.length === 0) throw new RoleNotAssignedError(role);
}

/** Whether the user holds a role at all, regardless of its status. */
export async function hasRole(userId: number, role: Role): Promise<boolean> {
  const rows = await db.execute<{ [key: string]: unknown; id: number }>(sql`
    SELECT id FROM user_roles WHERE user_id = ${userId} AND role = ${role}
  `);
  return rows.length > 0;
}
