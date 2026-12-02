/** Local PostgreSQL regression checks. Mail and Google verification are mocked; no external calls.
 * node --env-file=.env.local scripts/test-auth-security.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { runInThisContext } from 'node:vm';
import { randomUUID, createHash } from 'node:crypto';
import ts from 'typescript';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import bcrypt from 'bcryptjs';

const target = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(target.hostname), 'Local database required');
assert.equal(process.env.ACCESS_MODE, 'open', 'Local open access mode required');
assert.equal(process.env.OTP_DEV_MODE, 'true', 'Local dev OTP mode required');
const client = postgres(target.toString(), { prepare: false, max: 5 });
const db = drizzle(client);
const prefix = `auth-r2-${Date.now()}`;
const ownerPassword = 'Owner-password-for-regression-51!';
const attackerPassword = 'Attacker-prereg-password-51!';
const changedPassword = 'Changed-owner-password-51!';
const attackerHash = await bcrypt.hash(attackerPassword, 10);
const mails = [];
let google;
let pausePasswordVerification;
const root = resolve('.');
const modules = new Map();
const nativeRequire = createRequire(import.meta.url);
const stubs = {
  '@/db': { db },
  '@/lib/mailer': { sendMail: async mail => { mails.push(mail); return true; } },
  '@/domains/activation/service': { recordActivation: async () => {} },
};
function load(file) {
  const path = resolve(root, file);
  if (modules.has(path)) return modules.get(path).exports;
  const loaded = { exports: {} };
  modules.set(path, loaded);
  const code = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  } }).outputText;
  const require = name => {
    if (stubs[name]) return stubs[name];
    if (name === './google-auth') return { verifyGoogleIdToken: async () => google,
      InvalidGoogleTokenError: class InvalidGoogleTokenError extends Error {} };
    if (name === './password') {
      const password = load('src/domains/identity/password.ts');
      return { ...password, verifyPassword: async (plain, hash) => {
        const result = await password.verifyPassword(plain, hash);
        const pause = pausePasswordVerification;
        if (pause) { pausePasswordVerification = undefined; await pause(); }
        return result;
      } };
    }
    if (name === './jwt') return { signAccessToken: async () => 'mock-access-token' };
    if (name === './roles' || name === '@/domains/identity/roles') return {
      ensureCreatorRole: async () => ({ role: 'INFLUENCER', status: 'INCOMPLETE', verificationStatus: 'UNVERIFIED' }),
      addRole: async () => {},
    };
    if (name.startsWith('@/')) {
      const relative = `src/${name.slice(2)}`;
      try { return load(`${relative}.ts`); } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return load(`${relative}/index.ts`);
      }
    }
    if (name.startsWith('.')) return load(resolve(dirname(path), `${name}.ts`));
    return nativeRequire(name);
  };
  runInThisContext(`(function(require,module,exports){${code}\n})`, { filename: path })(require, loaded, loaded.exports);
  return loaded.exports;
}
const auth = load('src/domains/identity/auth-service.ts');
const refresh = load('src/domains/identity/refresh-token.ts');
const waitlist = load('src/domains/waitlist/index.ts');
async function seed(suffix, verified = false) {
  const email = `${prefix}-${suffix}@example.invalid`;
  const [row] = await client`INSERT INTO users (email,name,password_hash,provider,email_verified,onboarding_completed,created_at)
    VALUES (${email},'Untrusted prereg name',${attackerHash},'EMAIL',${verified},false,now()) RETURNING user_id`;
  return { email, id: Number(row.user_id) };
}
async function checkPassword(email, password, succeeds) {
  if (succeeds) assert.ok((await auth.loginWithEmail(email, password)).refreshToken);
  else await assert.rejects(auth.loginWithEmail(email, password), auth.InvalidCredentialsError);
}
try {
  const [migration] = await client`SELECT relrowsecurity FROM pg_class WHERE oid = 'signup_challenges'::regclass`;
  assert.equal(migration.relrowsecurity, true);
  await assert.rejects(client`INSERT INTO signup_challenges (id,email,name,password_hash,code,expires_at)
    VALUES (${randomUUID()},'NOT-normalized@example.invalid','x',${attackerHash},'123456',now())`);
  await assert.rejects(client`INSERT INTO signup_challenges (id,email,name,password_hash,code,expires_at)
    VALUES (${randomUUID()},'normalized@example.invalid','x',${attackerHash},'12345',now())`);
  console.log('PASS V51: RLS enabled; email and code integrity constraints reject invalid data');

  const user = await seed('prereg');
  const owner = await auth.signupWithEmail(user.email, ownerPassword, 'Owner name');
  const attacker = await auth.signupWithEmail(user.email, attackerPassword, 'Attacker name');
  assert.notEqual(owner.challengeId, attacker.challengeId);
  // Force distinguishable challenge codes so this test never depends on random collisions.
  await client`UPDATE signup_challenges SET code = '123456' WHERE id = ${owner.challengeId}`;
  await client`UPDATE signup_challenges SET code = '654321' WHERE id = ${attacker.challengeId}`;
  await assert.rejects(auth.verifyEmailOtp(user.email, '654321', owner.challengeId), /Invalid or expired/);
  assert.equal((await client`SELECT email_verified FROM users WHERE user_id=${user.id}`)[0].email_verified, false);
  const verified = await auth.verifyEmailOtp(user.email, '123456', owner.challengeId);
  assert.equal(verified.emailVerified, true);
  assert.equal(verified.name, 'Owner name');
  await checkPassword(user.email, ownerPassword, true);
  await checkPassword(user.email, attackerPassword, false);
  await assert.rejects(auth.verifyEmailOtp(user.email, '123456', owner.challengeId), /Invalid or expired/);
  await assert.rejects(auth.verifyEmailOtp(user.email, '654321', attacker.challengeId), /already verified/);
  console.log('PASS prereg takeover: racing signup cannot replace exact owner challenge credentials; cross-code and replay rejected');

  const newEmail = `${prefix}-new@example.invalid`;
  const challenge = await auth.signupWithEmail(newEmail, ownerPassword, 'New owner');
  assert.equal((await client`SELECT 1 FROM users WHERE email=${newEmail}`).length, 0);
  const resent = await auth.resendOtp(newEmail, challenge.challengeId);
  assert.equal(resent.challengeId, challenge.challengeId);
  await assert.rejects(auth.resendOtp(`${prefix}-wrong@example.invalid`, challenge.challengeId), /Signup expired/);
  await assert.rejects(auth.verifyEmailOtp(newEmail, '000000', challenge.challengeId), /Invalid or expired/);
  const attempts = await Promise.allSettled([
    auth.verifyEmailOtp(newEmail, resent.devOtp, challenge.challengeId),
    auth.verifyEmailOtp(newEmail, resent.devOtp, challenge.challengeId),
  ]);
  assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1);
  await checkPassword(newEmail, ownerPassword, true);
  const expired = await auth.signupWithEmail(`${prefix}-expired@example.invalid`, ownerPassword, 'Expiry');
  await client`UPDATE signup_challenges SET expires_at=now()-interval '1 second' WHERE id=${expired.challengeId}`;
  await assert.rejects(auth.verifyEmailOtp(`${prefix}-expired@example.invalid`, expired.devOtp, expired.challengeId), /Invalid or expired/);
  console.log('PASS challenge lifecycle: no premature user; scoped resend, invalid/expired code and simultaneous consumption');

  const legacy = await seed('legacy');
  await assert.rejects(auth.loginWithEmail(legacy.email, attackerPassword), /Please sign up again/);
  const googleUser = await seed('google');
  const googleSession = await refresh.createRefreshToken(googleUser.id);
  google = { email: googleUser.email, name: 'Google owner', emailVerified: false };
  await assert.rejects(auth.authenticateWithGoogle('mock'), /must be verified/);
  google.emailVerified = true;
  await auth.authenticateWithGoogle('mock');
  const [adopted] = await client`SELECT password_hash,email_verified,name FROM users WHERE user_id=${googleUser.id}`;
  assert.equal(adopted.password_hash, null); assert.equal(adopted.email_verified, true); assert.equal(adopted.name, 'Google owner');
  await assert.rejects(refresh.verifyRefreshToken(googleSession), /revoked/);
  await checkPassword(googleUser.email, attackerPassword, false);
  const trustedGoogle = await seed('trusted-google', true);
  google = { email: trustedGoogle.email, name: 'Google', emailVerified: true };
  await auth.authenticateWithGoogle('mock');
  await checkPassword(trustedGoogle.email, attackerPassword, true);
  console.log('PASS Google: verified inbox required; prereg credentials/profile removed, sessions revoked; verified account password retained');

  const inviteUser = await seed('invite');
  const inviteToken = randomUUID();
  await client`INSERT INTO waitlist (email,role,status,invite_token_hash,invite_expires_at)
    VALUES (${inviteUser.email},'CREATOR','APPROVED',${createHash('sha256').update(inviteToken).digest('hex')},now()+interval '1 day')`;
  assert.equal((await waitlist.lookupInvite(inviteToken)).email, inviteUser.email);
  await auth.signupWithInvite(inviteToken, 'Invite owner', ownerPassword);
  await checkPassword(inviteUser.email, ownerPassword, true);
  await checkPassword(inviteUser.email, attackerPassword, false);
  await assert.rejects(auth.signupWithInvite(inviteToken, 'Again', attackerPassword), /already been used/);
  console.log('PASS invite: unverified prereg account adopted using invite password; used link cannot replace verified credentials');

  const loginRace = await seed('login-race', true);
  let releaseLogin;
  let checkedPassword;
  const checked = new Promise(resolve => { checkedPassword = resolve; });
  const released = new Promise(resolve => { releaseLogin = resolve; });
  pausePasswordVerification = async () => { checkedPassword(); await released; };
  const staleLogin = auth.loginWithEmail(loginRace.email, attackerPassword);
  await checked;
  await auth.setPassword(loginRace.id, attackerPassword, ownerPassword);
  releaseLogin();
  await assert.rejects(staleLogin, auth.InvalidCredentialsError);
  assert.equal(Number((await client`SELECT count(*) FROM jwt_refresh_tokens WHERE user_id=${loginRace.id} AND revoked=false`)[0].count), 0);
  console.log('PASS deterministic login/password race: a login paused after checking old password cannot mint a surviving session');

  const sessionA = await refresh.createRefreshToken(user.id);
  const sessionB = await refresh.createRefreshToken(user.id);
  await assert.rejects(auth.setPassword(user.id, 'wrong-current-password', changedPassword), /Current password/);
  await refresh.verifyRefreshToken(sessionA);
  await auth.setPassword(user.id, ownerPassword, changedPassword);
  await assert.rejects(refresh.verifyRefreshToken(sessionA), /revoked/);
  await assert.rejects(refresh.verifyRefreshToken(sessionB), /revoked/);
  await checkPassword(user.email, ownerPassword, false);
  await checkPassword(user.email, changedPassword, true);
  const raceToken = await refresh.createRefreshToken(user.id);
  await Promise.allSettled([refresh.rotateRefreshToken(raceToken), auth.setPassword(user.id, changedPassword, ownerPassword)]);
  assert.equal(Number((await client`SELECT count(*) FROM jwt_refresh_tokens WHERE user_id=${user.id} AND revoked=false`)[0].count), 0);
  await auth.setPassword(googleUser.id, undefined, ownerPassword);
  await checkPassword(googleUser.email, ownerPassword, true);
  console.log('PASS password change: wrong current rejected; all refresh sessions revoked; concurrent rotation cannot survive; Google account can add password');
  const resetUser = await seed('reset', true);
  const resetSession = await refresh.createRefreshToken(resetUser.id);
  const resetCode = await auth.requestPasswordReset(resetUser.email);
  await auth.resetPassword(resetUser.email, resetCode, ownerPassword);
  await assert.rejects(refresh.verifyRefreshToken(resetSession), /revoked/);
  await checkPassword(resetUser.email, attackerPassword, false);
  await checkPassword(resetUser.email, ownerPassword, true);
  await assert.rejects(auth.resetPassword(resetUser.email, resetCode, attackerPassword), /No valid password reset code/);
  console.log('PASS reset regression: credential replacement and session revocation remain atomic; reset code consumed');
  assert.ok(mails.length > 0);
  console.log('PASS all auth regressions with mocked outbound email and Google; actual external integration not exercised');
} finally {
  await client`DELETE FROM users WHERE email LIKE ${prefix + '%'}`;
  await client`DELETE FROM signup_challenges WHERE email LIKE ${prefix + '%'}`;
  await client`DELETE FROM waitlist WHERE email LIKE ${prefix + '%'}`;
  await client`DELETE FROM otp_codes WHERE identifier LIKE ${prefix + '%'}`;
  await client`DELETE FROM rate_limit_windows WHERE key LIKE ${prefix + '%'}`;
  await client.end();
}
