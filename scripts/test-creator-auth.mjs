/** Local integration check. Run with a dev server: node --env-file=.env.local scripts/test-creator-auth.mjs */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';

const dbUrl = new URL(process.env.DATABASE_URL);
const origin = new URL(process.env.TEST_BASE_URL || 'http://localhost:3000');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(dbUrl.hostname), 'Use local PostgreSQL for this check');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), 'Use a local app server');
assert.equal(process.env.ACCESS_MODE, 'open', 'This check requires local open access mode');
const sql = postgres(dbUrl.toString(), { max: 1, prepare: false });
const prefix = `voxlae-check-${Date.now()}`;
const password = 'Local-only-creator-check-49!';
const hash = await bcrypt.hash(password, 10);
const ids = [];
const testIp = '127.0.0.149';
const key = new TextEncoder().encode(process.env.JWT_SECRET);
const algorithm = key.length >= 64 ? 'HS512' : key.length >= 48 ? 'HS384' : 'HS256';
const marker = new Error('rollback migration fixtures');

async function seed(client, suffix, role, status = 'ACTIVE') {
  const email = `${prefix}-${suffix}@example.invalid`;
  const [row] = await client`INSERT INTO users (email, name, password_hash, provider, email_verified, onboarding_completed, active_role, created_at)
    VALUES (${email}, 'Workspace check', ${hash}, 'EMAIL', true, ${status === 'ACTIVE'}, ${role}, now()) RETURNING user_id`;
  const id = Number(row.user_id);
  if (role) await client`INSERT INTO user_roles (user_id, role, status, verification_status) VALUES (${id}, ${role}, ${status}, 'VERIFIED')`;
  return { id, email };
}
async function request(path, { token, cookie, method = 'GET', body } = {}) {
  const response = await fetch(new URL(path, origin), { method, redirect: 'manual', headers: {
    'x-forwarded-for': testIp,
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    ...(cookie ? { cookie } : {}),
    ...(body ? { 'content-type': 'application/json' } : {}),
  }, body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  let json; try { json = JSON.parse(text); } catch { /* redirects can return HTML */ }
  return { status: response.status, headers: response.headers, json, text };
}
async function verify(token) { return (await jwtVerify(token, key, { algorithms: [algorithm] })).payload; }
function singleRole(data) {
  assert.equal(data.activeRole, 'INFLUENCER');
  assert.deepEqual(data.roles.map(role => typeof role === 'string' ? role : role.role), ['INFLUENCER']);
}

try {
  // The migration preserves completed creator setup and legacy data while assigning everyone.
  try {
    await sql.begin(async tx => {
      const complete = await seed(tx, 'migration-complete', 'INFLUENCER');
      const legacy = await seed(tx, 'migration-legacy', 'BRAND');
      const empty = await seed(tx, 'migration-empty', null, 'INCOMPLETE');
      await tx.unsafe(await readFile(new URL('../db/migration/V49__single_creator_workspace.sql', import.meta.url), 'utf8'));
      const rows = await tx`SELECT u.user_id, u.active_role, u.onboarding_completed, ur.status
        FROM users u JOIN user_roles ur ON ur.user_id = u.user_id AND ur.role = 'INFLUENCER'
        WHERE u.user_id IN (${complete.id}, ${legacy.id}, ${empty.id})`;
      assert.equal(rows.length, 3);
      for (const row of rows) {
        assert.equal(row.active_role, 'INFLUENCER');
        assert.equal(row.status, Number(row.user_id) === complete.id ? 'ACTIVE' : 'INCOMPLETE');
        assert.equal(row.onboarding_completed, Number(row.user_id) === complete.id);
      }
      assert.equal((await tx`SELECT 1 FROM user_roles WHERE user_id = ${legacy.id} AND role = 'BRAND'`).length, 1);
      throw marker;
    });
  } catch (error) { if (error !== marker) throw error; }
  console.log('PASS migration: setup preserved, legacy data retained, missing workspace assigned');

  let legacyFixture;
  let latest;
  for (const [suffix, role, status] of [
    ['new', null, 'INCOMPLETE'], ['legacy', 'BRAND', 'ACTIVE'],
    ['complete', 'INFLUENCER', 'ACTIVE'], ['incomplete', 'INFLUENCER', 'INCOMPLETE'],
  ]) {
    const user = await seed(sql, suffix, role, status); ids.push(user.id);
    if (suffix === 'legacy') legacyFixture = user;
    const login = await request('/api/auth/login', { method: 'POST', body: { email: user.email, password } });
    assert.equal(login.status, 200, login.json?.message);
    const data = login.json.data; singleRole(data);
    assert.equal(data.isNewUser, false);
    assert.equal(data.requiresOnboarding, suffix !== 'complete');
    singleRole(await verify(data.accessToken));
    const me = await request('/api/auth/me', { token: data.accessToken });
    assert.equal(me.status, 200); singleRole(me.json.data);
    assert.equal(me.json.data.onboardingCompleted, suffix === 'complete');
    const again = await request('/api/auth/login', { method: 'POST', body: { email: user.email, password } });
    assert.equal(again.status, 200);
    assert.equal((await sql`SELECT 1 FROM user_roles WHERE user_id = ${user.id} AND role = 'INFLUENCER'`).length, 1);
    latest = { ...data, email: user.email, cookie: login.headers.get('set-cookie')?.split(';')[0] };
    console.log(`PASS ${suffix} account: one workspace, correct setup state, repeated login safe`);
  }
  const oldToken = await new SignJWT({ userId: legacyFixture.id, email: legacyFixture.email, roles: ['BRAND'], activeRole: 'BRAND' })
    .setProtectedHeader({ alg: algorithm }).setSubject(legacyFixture.email).setIssuedAt().setExpirationTime('5m').sign(key);
  const upgraded = await request('/api/auth/me', { token: oldToken });
  assert.equal(upgraded.status, 200); assert.ok(upgraded.json.data.accessToken);
  singleRole(await verify(upgraded.json.data.accessToken));
  assert.equal((await request('/api/brand/profile', { token: oldToken })).status, 403);
  console.log('PASS legacy session upgraded; retired workspace rejected');

  const emailUser = await seed(sql, 'email-verification', null, 'INCOMPLETE'); ids.push(emailUser.id);
  await sql`UPDATE users SET email_verified = false WHERE user_id = ${emailUser.id}`;
  await sql`INSERT INTO otp_codes (identifier,otp_type,code,expires_at,used,created_at)
    VALUES (${emailUser.email},'EMAIL','123456',now()+interval '5 minutes',false,now())`;
  assert.equal((await request('/api/auth/email/verify-otp', { method: 'POST', body: { email: emailUser.email, otp: '123456' } })).status, 400);
  assert.equal((await sql`SELECT email_verified FROM users WHERE user_id=${emailUser.id}`)[0].email_verified, false);
  const challengeId = randomUUID();
  await sql`INSERT INTO signup_challenges (id,email,name,password_hash,code,expires_at)
    VALUES (${challengeId},${emailUser.email},'Verified owner',${hash},'123456',now()+interval '5 minutes')`;
  assert.equal((await request('/api/auth/email/verify-otp', { method: 'POST', body: { email: emailUser.email, challengeId, otp: '000000' } })).status, 400);
  const verified = await request('/api/auth/email/verify-otp', { method: 'POST', body: { email: emailUser.email, challengeId, otp: '123456' } });
  assert.equal(verified.status, 200); singleRole(verified.json.data);
  assert.equal(verified.json.data.isNewUser, false);
  assert.equal(verified.json.data.requiresOnboarding, true);
  assert.equal((await request('/api/auth/email/verify-otp', { method: 'POST', body: { email: emailUser.email, challengeId, otp: '123456' } })).status, 400);
  console.log('PASS email verification assigns the workspace; invalid and reused codes rejected');

  const invitedEmail = `${prefix}-invite@example.invalid`;
  const inviteToken = `${prefix}-local-test-invite-token`;
  const inviteHash = createHash('sha256').update(inviteToken).digest('hex');
  await sql`INSERT INTO waitlist (email, role, status, invite_token_hash, invite_expires_at)
    VALUES (${invitedEmail}, 'BRAND', 'APPROVED', ${inviteHash}, now() + interval '1 day')`;
  const invited = await request('/api/auth/signup/invite', { method: 'POST', body: { token: inviteToken, name: 'Invited workspace check', password } });
  const [inviteUser] = await sql`SELECT user_id FROM users WHERE email = ${invitedEmail}`;
  if (inviteUser) ids.push(Number(inviteUser.user_id));
  assert.equal(invited.status, 200, invited.json?.message); singleRole(invited.json.data);
  assert.equal(invited.json.data.requiresOnboarding, true);
  console.log('PASS legacy waitlist invitation creates the same workspace');

  const refreshed = await request('/api/auth/refresh', { method: 'POST', cookie: latest.cookie });
  assert.equal(refreshed.status, 200); singleRole(await verify(refreshed.json.data.accessToken));
  assert.equal((await request('/api/auth/refresh', { method: 'POST' })).status, 401);
  assert.equal((await request('/api/user/roles')).status, 401);
  assert.equal((await request('/api/user/roles', { token: latest.accessToken, method: 'POST', body: { role: 'BRAND' } })).status, 400);
  assert.equal((await request('/api/user/roles/switch', { token: latest.accessToken, method: 'POST', body: { role: 'BRAND' } })).status, 400);
  assert.equal((await request('/api/waitlist', { method: 'POST', body: { email: `${prefix}-invalid@example.invalid`, role: 'BRAND' } })).status, 400);
  console.log('PASS refresh, unauthenticated requests and retired role writes');

  const nextPassword = password + '-changed';
  const rejectedChange = await request('/api/auth/password', { token: latest.accessToken, method: 'PATCH', body: { currentPassword: 'incorrect', newPassword: nextPassword } });
  assert.equal(rejectedChange.status, 401);
  const passwordChange = await request('/api/auth/password', { token: latest.accessToken, method: 'PATCH', body: { currentPassword: password, newPassword: nextPassword } });
  assert.equal(passwordChange.status, 200);
  assert.ok(passwordChange.headers.get('set-cookie')?.includes('Max-Age=0'));
  const rotatedCookie = refreshed.headers.get('set-cookie')?.split(';')[0];
  assert.equal((await request('/api/auth/refresh', { method: 'POST', cookie: rotatedCookie })).status, 401);
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: latest.email, password } })).status, 401);
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: latest.email, password: nextPassword } })).status, 200);
  console.log('PASS password API clears current cookie, rejects old sessions/password and accepts new password');

  const oldPage = await request('/select-role');
  assert.ok(oldPage.headers.get('location') === '/influencer/dashboard' || oldPage.text.includes('/influencer/dashboard'));
  assert.ok(!oldPage.text.includes('Choose your role'));
  console.log('PASS old role-selection URL redirects to the workspace');
  const legacySignup = await request('/signup?role=CREATOR');
  assert.ok(legacySignup.headers.get('location') === '/signup' || legacySignup.text.includes('url=/signup'));
  const landing = await request('/');
  assert.ok(!landing.text.includes('/signup?role='));
  console.log('PASS clean signup links and legacy role-query redirect');
} finally {
  if (ids.length) await sql`DELETE FROM users WHERE user_id IN ${sql(ids)}`;
  await sql`DELETE FROM waitlist WHERE email LIKE ${prefix + '%'}`;
  await sql`DELETE FROM otp_codes WHERE identifier LIKE ${prefix + '%'}`;
  await sql`DELETE FROM signup_challenges WHERE email LIKE ${prefix + '%'}`;
  await sql`DELETE FROM rate_limit_windows WHERE key = ${testIp} OR key LIKE ${prefix + '%'}`;
  await sql.end();
}
