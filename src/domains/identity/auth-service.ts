import { sql } from "drizzle-orm";
import { db } from "@/db";
import { recordActivation } from "@/domains/activation/service";
import { signAccessToken, type Role } from "./jwt";
import { createRefreshToken } from "./refresh-token";
import { verifyGoogleIdToken, InvalidGoogleTokenError } from "./google-auth";
import { ensureCreatorRole } from "./roles";
import { assertAccess, isAdminEmail } from "./access";
import { claimWaitlistSpot, consumeInvite } from "@/domains/waitlist";
import { hashPassword, verifyPassword } from "./password";
import {
  generateAndSendOtp,
  maskEmail,
  verifyOtp,
  sendSignupChallenge,
  reserveSignupVerification,
  matchesOtp,
  InvalidOtpError,
  OTP_TYPE_PASSWORD_RESET,
} from "./otp";

/** Google sign-in requires a verified inbox before creating or adopting an account. */

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  name: string;
  email: string;
  requiresOnboarding: boolean;
  emailVerified: boolean;
  isNewUser: boolean;
  activeRole: Role | null;
  roles: { role: Role; status: string; verificationStatus: string }[];
}

export interface OnboardingColumns {
  name?: string | null;
  [key: string]: unknown;
}

export async function authenticateWithGoogle(
  idToken: string,
  columns?: OnboardingColumns | null,
): Promise<AuthResponse> {
  const google = await verifyGoogleIdToken(idToken);
  if (!google.emailVerified) throw new InvalidGoogleTokenError("Google email must be verified");
  const email = google.email.toLowerCase().trim();
  await assertAccess(email);
  const user = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`);
    const [existing] = await tx.execute<UserRow>(sql`
      SELECT user_id, name, email_verified, onboarding_completed FROM users
      WHERE lower(email) = ${email} FOR UPDATE
    `);
    if (!existing) {
      const [created] = await tx.execute<{ user_id: number; name: string }>(sql`
        INSERT INTO users (name, email, provider, email_verified, onboarding_completed, last_login_at, created_at)
        VALUES (${columns?.name || google.name || ""}, ${email}, 'GOOGLE', true, ${Boolean(columns)}, now(), now())
        RETURNING user_id, name
      `);
      return created;
    }
    // Credentials and profile submitted before inbox ownership was proven are untrusted.
    const [updated] = await tx.execute<{ user_id: number; name: string }>(sql`
      UPDATE users SET
        password_hash = CASE WHEN email_verified IS DISTINCT FROM true THEN NULL ELSE password_hash END,
        name = CASE WHEN email_verified IS DISTINCT FROM true THEN ${columns?.name || google.name || ""}
                    WHEN ${Boolean(columns)} AND NOT onboarding_completed THEN ${columns?.name || existing.name || google.name || ""}
                    ELSE name END,
        provider = CASE WHEN email_verified IS DISTINCT FROM true THEN 'GOOGLE' ELSE COALESCE(provider, 'GOOGLE') END,
        onboarding_completed = CASE WHEN email_verified IS DISTINCT FROM true THEN ${Boolean(columns)}
                                    ELSE onboarding_completed OR ${Boolean(columns)} END,
        email_verified = true, last_login_at = now()
      WHERE user_id = ${existing.user_id} RETURNING user_id, name
    `);
    if (existing.email_verified !== true) {
      await tx.execute(sql`UPDATE jwt_refresh_tokens SET revoked = true WHERE user_id = ${existing.user_id}`);
    }
    return updated;
  });
  const userId = Number(user.user_id);
  await claimWaitlistSpot(userId, email);
  const auth = await buildAuthResponse(userId, email, user.name, true);
  await recordActivation(userId, "account_verified");
  return auth;
}

// ==================== SHARED ====================

/**
 * Everything needed to answer an authentication call for an existing user row.
 *
 * Extracted because `authenticateWithGoogle`, `loginWithEmail` and `verifyEmailOtp` all ended with
 * the same six steps in the Java, and the one that matters is `ensureActiveRole` — a user with
 * roles but no `active_role` gets a null-role token, and every role-guarded endpoint then refuses
 * them. Duplicating that per flow is how one path ends up missing it.
 */
async function buildAuthResponse(
  userId: number,
  email: string,
  name: string,
  emailVerified: boolean,
  issuedRefreshToken?: string,
): Promise<AuthResponse> {
  await assertAccess(email);
  const creator = await ensureCreatorRole(userId);
  const accessToken = await signAccessToken({ userId, email, roles: ["INFLUENCER"], activeRole: "INFLUENCER" });
  const refreshToken = issuedRefreshToken ?? await createRefreshToken(userId);
  return {
    accessToken, refreshToken, name, email, emailVerified,
    requiresOnboarding: creator.status !== "ACTIVE",
    isNewUser: false,
    activeRole: "INFLUENCER",
    roles: [creator],
  };
}

interface UserRow {
  // `db.execute` constrains its row type to `Record<string, unknown>`, so an interface has to
  // declare an index signature to be usable as the generic argument.
  [key: string]: unknown;
  user_id: number;
  name: string | null;
  email: string;
  password_hash: string | null;
  provider: string | null;
  email_verified: boolean | null;
  onboarding_completed: boolean | null;
  active_role: string | null;
}

/** Case-insensitive lookup, matching the `lower(email)` comparison used throughout. */
async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const rows = await db.execute<UserRow>(sql`
    SELECT user_id, name, email, password_hash, provider, email_verified,
           onboarding_completed, active_role
    FROM users WHERE lower(email) = lower(${email})
  `);
  return rows[0];
}

// ==================== ERRORS ====================

/** 401 INVALID_CREDENTIALS. */
export class InvalidCredentialsError extends Error {
  constructor(message = "Invalid email or password") {
    super(message);
    this.name = "InvalidCredentialsError";
  }
}

/** 409 USER_ALREADY_EXISTS. */
export class UserAlreadyExistsError extends Error {
  constructor(email: string) {
    super(`User already exists with email: ${email}`);
    this.name = "UserAlreadyExistsError";
  }
}

/**
 * 401 — the token verifies but the user row it names no longer exists.
 *
 * Distinct from an invalid token on purpose: the token is genuine, the account is not. The client
 * still needs to treat it as signed out, hence 401 rather than 404.
 */
export class AccountGoneError extends Error {
  constructor() {
    super("This account no longer exists. Please sign in again.");
    this.name = "AccountGoneError";
  }
}

/** Legacy 403 EMAIL_NOT_VERIFIED response, retained for compatible error mapping. */
export class EmailNotVerifiedError extends Error {
  constructor(public readonly email: string) {
    super("Please verify your email before logging in");
    this.name = "EmailNotVerifiedError";
  }
}

// ==================== EMAIL / PASSWORD ====================

export interface EmailSignupResponse {
  message: string;
  email: string;
  requiresEmailVerification: boolean;
  devOtp: string | null;
  challengeId: string;
}

/** `Bob` from `bob@example.com`, matching `deriveNameFromEmail`. */
function deriveNameFromEmail(email: string): string {
  if (!email.includes("@")) return "";
  const local = email.split("@")[0];
  return local.charAt(0).toUpperCase() + local.slice(1);
}

/**
 * Email + password signup. Ports `AuthService.signupWithEmail`.
 *
 * Each attempt stores its own pending credentials. Existing unverified rows are adopted only
 * after that exact challenge is proven; another signup cannot replace its password.
 */
export async function signupWithEmail(
  email: string,
  password: string,
  name?: string | null,
): Promise<EmailSignupResponse> {
  const normalized = email.toLowerCase().trim();
  await assertAccess(normalized);
  const existing = await findUserByEmail(normalized);

  if (existing?.email_verified === true) throw new UserAlreadyExistsError(normalized);
  const challenge = await sendSignupChallenge(normalized, {
    passwordHash: await hashPassword(password),
    name: name?.trim() || deriveNameFromEmail(normalized),
  });
  return {
    message: "Verification code sent to your email",
    email: normalized,
    requiresEmailVerification: true,
    ...challenge,
  };
}

/**
 * Verify the signup code and issue tokens. Ports `AuthService.verifyEmailOtp`.
 *
 * Challenge consumption and credential adoption share one transaction. Legacy unbound email
 * codes cannot promote a password supplied before the inbox owner started this signup.
 */
export async function verifyEmailOtp(
  email: string,
  otp: string,
  challengeId: string,
): Promise<AuthResponse> {
  const normalized = email.toLowerCase().trim();
  await assertAccess(normalized);
  await reserveSignupVerification(normalized);
  const user = await db.transaction(async (tx) => {
    const [challenge] = await tx.execute<{ password_hash: string; name: string; code: string }>(sql`
      SELECT password_hash, name, code FROM signup_challenges
      WHERE id = ${challengeId} AND email = ${normalized} AND expires_at > now() FOR UPDATE
    `);
    if (!challenge || !matchesOtp(otp, challenge.code)) throw new InvalidOtpError("Invalid or expired signup code. Please try again or sign up again.");
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${normalized}, 0))`);
    const [existing] = await tx.execute<UserRow>(sql`
      SELECT user_id, email_verified FROM users WHERE lower(email) = ${normalized} FOR UPDATE
    `);
    if (existing?.email_verified === true) throw new InvalidOtpError("Email already verified. Please sign in.");
    let userId: number;
    if (existing) {
      userId = Number(existing.user_id);
      await tx.execute(sql`
        UPDATE users SET password_hash = ${challenge.password_hash}, name = ${challenge.name},
          provider = 'EMAIL', email_verified = true, onboarding_completed = false, last_login_at = now()
        WHERE user_id = ${userId}
      `);
      await tx.execute(sql`UPDATE jwt_refresh_tokens SET revoked = true WHERE user_id = ${userId}`);
    } else {
      const [created] = await tx.execute<{ user_id: number }>(sql`
        INSERT INTO users (email, name, password_hash, provider, email_verified, onboarding_completed, last_login_at, created_at)
        VALUES (${normalized}, ${challenge.name}, ${challenge.password_hash}, 'EMAIL', true, false, now(), now())
        RETURNING user_id
      `);
      userId = Number(created.user_id);
    }
    await tx.execute(sql`DELETE FROM signup_challenges WHERE id = ${challengeId}`);
    return { userId, name: challenge.name };
  });
  await claimWaitlistSpot(user.userId, normalized);
  const auth = await buildAuthResponse(user.userId, normalized, user.name, true);
  await recordActivation(user.userId, "account_verified");
  return auth;
}

/**
 * Create an account from an invite link (`/signup?invite=<token>`), and sign them straight in.
 *
 * No verification code: the link was emailed to this address, so opening it already proves they
 * own the inbox — the same thing the code proves. The email comes from the invite, never from the
 * request, so a link cannot be used to claim a different address. The invite is consumed
 * atomically first, so a double-submit or a second person with the same link cannot both succeed.
 */
export async function signupWithInvite(
  token: string,
  name: string,
  password: string,
): Promise<AuthResponse> {
  const { email } = await consumeInvite(token);
  const normalized = email.toLowerCase().trim();
  const passwordHash = await hashPassword(password);
  const displayName = name.trim() || deriveNameFromEmail(normalized);
  const userId = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${normalized}, 0))`);
    const [existing] = await tx.execute<UserRow>(sql`
      SELECT user_id, email_verified FROM users WHERE lower(email) = ${normalized} FOR UPDATE
    `);
    if (existing?.email_verified === true) throw new UserAlreadyExistsError(normalized);
    if (existing) {
      await tx.execute(sql`
        UPDATE users SET name = ${displayName}, password_hash = ${passwordHash}, provider = 'EMAIL',
          email_verified = true, onboarding_completed = false, last_login_at = now()
        WHERE user_id = ${existing.user_id}
      `);
      await tx.execute(sql`UPDATE jwt_refresh_tokens SET revoked = true WHERE user_id = ${existing.user_id}`);
      return Number(existing.user_id);
    }
    const [created] = await tx.execute<{ user_id: number }>(sql`
      INSERT INTO users (email, name, password_hash, provider, email_verified, onboarding_completed, last_login_at, created_at)
      VALUES (${normalized}, ${displayName}, ${passwordHash}, 'EMAIL', true, false, now(), now()) RETURNING user_id
    `);
    return Number(created.user_id);
  });
  await claimWaitlistSpot(userId, normalized);
  console.info(`[auth] created account from invite ${maskEmail(normalized)}`);

  const auth = await buildAuthResponse(userId, normalized, displayName, true);
  await recordActivation(userId, "account_verified");
  return auth;
}

/** Resend the signup code. Refuses for an already-verified address, as the Java did. */
export async function resendOtp(email: string, challengeId: string): Promise<EmailSignupResponse> {
  const normalized = email.toLowerCase().trim();
  await assertAccess(normalized);
  const user = await findUserByEmail(normalized);
  if (user?.email_verified === true) throw new InvalidOtpError("Email already verified. Please sign in.");
  const challenge = await sendSignupChallenge(normalized, { challengeId });
  return {
    message: "Verification code sent to your email",
    email: normalized,
    requiresEmailVerification: true,
    ...challenge,
  };
}

/**
 * Email + password login. Ports `AuthService.loginWithEmail`.
 *
 * Legacy unverified rows must restart signup so their password is attached to a new challenge.
 */
export async function loginWithEmail(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const normalized = email.toLowerCase().trim();
  const user = await findUserByEmail(normalized);
  if (!user) throw new InvalidCredentialsError();

  if (!(await verifyPassword(password, user.password_hash))) {
    throw new InvalidCredentialsError();
  }

  // Before the unverified-email branch below: that one emails a fresh code, and someone who is not
  // allowed in should not be sent one only to be refused after entering it.
  await assertAccess(normalized);

  if (user.email_verified !== true) {
    throw new InvalidCredentialsError("Signup is incomplete. Please sign up again to verify your email and set your password.");
  }

  // Recheck the hash and issue the refresh token while holding the same lock password changes use.
  // Otherwise a login that checked the old hash could mint a session just after all sessions were revoked.
  const refreshToken = await db.transaction(async (tx) => {
    const [locked] = await tx.execute<UserRow>(sql`
      SELECT password_hash, email_verified FROM users WHERE user_id = ${user.user_id} FOR UPDATE
    `);
    if (!locked || locked.email_verified !== true || !(await verifyPassword(password, locked.password_hash))) {
      throw new InvalidCredentialsError();
    }
    await tx.execute(sql`UPDATE users SET last_login_at = now() WHERE user_id = ${user.user_id}`);
    return createRefreshToken(Number(user.user_id), tx);
  });
  console.info(`[auth] email login ${maskEmail(normalized)}`);
  return buildAuthResponse(Number(user.user_id), user.email, user.name ?? "", true, refreshToken);
}

/**
 * Step 1 of password reset. Ports `AuthService.requestPasswordReset`.
 *
 * Returns normally whether or not the address is eligible. Revealing which emails have accounts
 * turns this endpoint into a membership oracle, so the caller sends the same generic message
 * either way. A Google-only account (no `password_hash`) is also treated as not eligible — there is
 * no password to reset, and issuing a reset code would let anyone who can read that inbox *create*
 * one.
 */
export async function requestPasswordReset(email: string): Promise<string | null> {
  const normalized = email.toLowerCase().trim();
  const user = await findUserByEmail(normalized);

  if (!user || !user.password_hash) {
    console.info(`[auth] password reset for non-eligible email ${maskEmail(normalized)}`);
    return null;
  }
  const devOtp = await generateAndSendOtp(normalized, OTP_TYPE_PASSWORD_RESET);
  console.info(`[auth] password reset code sent to ${maskEmail(normalized)}`);
  return devOtp;
}

/**
 * Step 2 of password reset. Ports `AuthService.resetPassword`.
 *
 * Revoking every refresh token is the part that must not be skipped: a password reset is what a
 * user does *because* they think someone else has access, and leaving 30-day refresh tokens alive
 * means the attacker keeps their session regardless.
 */
export async function resetPassword(
  email: string,
  otp: string,
  newPassword: string,
): Promise<void> {
  const normalized = email.toLowerCase().trim();
  await verifyOtp(normalized, otp, OTP_TYPE_PASSWORD_RESET);

  const user = await findUserByEmail(normalized);
  if (!user) throw new InvalidCredentialsError();

  const passwordHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT user_id FROM users WHERE user_id = ${user.user_id} FOR UPDATE`);
    await tx.execute(sql`
      UPDATE users SET password_hash = ${passwordHash}, email_verified = true WHERE user_id = ${user.user_id}
    `);
    await tx.execute(sql`UPDATE jwt_refresh_tokens SET revoked = true WHERE user_id = ${user.user_id} AND revoked = false`);
  });
  console.info(`[auth] password reset completed for ${maskEmail(normalized)}`);
}

/**
 * Add or change the password of the signed-in user. Ports `AuthService.setPassword`.
 *
 * `currentPassword` is required only when one is already set — that is what lets a Google-only
 * account add a password without having one to prove. When a password does exist it is required
 * even though the caller is already authenticated, because a stolen access token should not be
 * enough to take over the account permanently.
 */
export async function setPassword(
  userId: number,
  currentPassword: string | null | undefined,
  newPassword: string,
): Promise<void> {
  const passwordHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    const [user] = await tx.execute<{ password_hash: string | null }>(sql`
      SELECT password_hash FROM users WHERE user_id = ${userId} FOR UPDATE
    `);
    if (!user) throw new InvalidCredentialsError();
    if (user.password_hash && (!currentPassword || !(await verifyPassword(currentPassword, user.password_hash)))) {
      throw new InvalidCredentialsError("Current password is incorrect");
    }
    await tx.execute(sql`UPDATE users SET password_hash = ${passwordHash} WHERE user_id = ${userId}`);
    await tx.execute(sql`UPDATE jwt_refresh_tokens SET revoked = true WHERE user_id = ${userId} AND revoked = false`);
  });
  console.info(`[auth] password set for user ${userId}`);
}

// ==================== SESSION ====================

/**
 * The `/auth/me` payload. Ports `UserMeResponse`.
 *
 * `hasPassword` is why `password_hash` is selected but never returned — the account page uses it to
 * decide between "Set a password" and "Change password".
 */
export interface UserMeResponse {
  userId: number;
  email: string;
  name: string | null;
  roles: { role: Role; status: string; verificationStatus: string }[];
  activeRole: Role | null;
  isNewUser: boolean;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  freelancerSlug: string | null;
  hasPassword: boolean;
  /** From `ADMIN_EMAILS` — see `access.ts`. Drives admin-only UI; the server re-checks on every admin call. */
  isAdmin: boolean;
}

/**
 * Ports `AuthController.getMe`, including its `ensureActiveRole` side effect.
 *
 * **Throws when the user row is gone**, which the Java did not — it mapped a missing user to a 200
 * full of nulls. That is wrong for the endpoint's main job: this is the frontend's session-liveness
 * probe, so a 200 tells a client whose account was just deleted that its session is still good, and
 * it carries on making calls that all fail differently. A deleted account is exactly the case the
 * probe exists to detect.
 */
export async function getMe(
  userId: number,
  emailFromToken: string,
): Promise<UserMeResponse> {
  const userRows = await db.execute<UserRow>(sql`
    SELECT user_id, name, email, password_hash, provider, email_verified,
           onboarding_completed, active_role
    FROM users WHERE user_id = ${userId}
  `);
  const user = userRows[0];
  if (!user) throw new AccountGoneError();

  const creator = await ensureCreatorRole(userId);
  return {
    userId,
    email: emailFromToken,
    name: user.name ?? null,
    roles: [creator],
    activeRole: "INFLUENCER",
    isNewUser: false,
    emailVerified: user.email_verified === true,
    onboardingCompleted: creator.status === "ACTIVE",
    freelancerSlug: null,
    hasPassword: Boolean(user.password_hash),
    isAdmin: isAdminEmail(user.email),
  };
}
