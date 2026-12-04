// Integration check for Voxlae Creator billing: trial, plan lock after the trial, Razorpay Checkout
// confirmation, webhooks (signature, once-only), cancellation and account deletion.
// Starts its own `next start` on BILLING_TEST_PORT (default 3101) from the existing production build,
// pointed at a fake Razorpay API, so no real Razorpay account is involved.
// Run with: node --env-file=.env.local scripts/test-store-billing.mjs   (after `pnpm build`)
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import postgres from 'postgres';
import { SignJWT } from 'jose';

const target = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw new Error('Billing checks require a local database.');
const port = Number(process.env.BILLING_TEST_PORT || 3101), fakePort = port + 1000;
const origin = `http://localhost:${port}`;
const KEY = 'rzp_test_fake', SECRET = 'fake_secret_for_tests', WEBHOOK = 'fake_webhook_secret';
const db = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const stamp = Date.now(); let userId; let server; let fake;

// ── Fake Razorpay ───────────────────────────────────────────────────────────
const subs = new Map(); const calls = []; let counter = 0;
fake = createServer((request, response) => {
  let body = ''; request.on('data', chunk => body += chunk); request.on('end', () => {
    const auth = request.headers.authorization; calls.push({ method: request.method, url: request.url, body: body && JSON.parse(body) });
    const send = (status, json) => { response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify(json)); };
    if (auth !== `Basic ${Buffer.from(`${KEY}:${SECRET}`).toString('base64')}`) return send(401, { error: { description: 'bad auth' } });
    const match = request.url.match(/^\/v1\/subscriptions(?:\/([^/]+))?(\/cancel)?$/);
    if (!match) return send(404, { error: { description: 'not found' } });
    if (request.method === 'POST' && !match[1]) { const id = `sub_test${stamp}${++counter}`; const sub = { id, plan_id: JSON.parse(body).plan_id, status: 'created', current_end: null, start_at: JSON.parse(body).start_at ?? null }; subs.set(id, sub); return send(200, sub); }
    const sub = subs.get(match[1]); if (!sub) return send(400, { error: { description: 'no such subscription' } });
    if (match[2]) { const atEnd = JSON.parse(body).cancel_at_cycle_end === 1; if (!atEnd) sub.status = 'cancelled'; sub.cancel_scheduled = atEnd; return send(200, sub); }
    return send(200, sub);
  });
}).listen(fakePort);

const sign = (secret, text) => createHmac('sha256', secret).update(text).digest('hex');
async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt++) { try { if ((await fetch(`${origin}/`)).status < 500) return; } catch {} await new Promise(r => setTimeout(r, 500)); }
  throw new Error('Test server did not start.');
}
let originalStart;
try {
  server = spawn('pnpm', ['exec', 'next', 'start', '-p', String(port)], { env: { ...process.env, RAZORPAY_KEY_ID: KEY, RAZORPAY_KEY_SECRET: SECRET, RAZORPAY_WEBHOOK_SECRET: WEBHOOK, RAZORPAY_PLAN_MONTHLY: 'plan_monthly_test', RAZORPAY_PLAN_YEARLY: 'plan_yearly_test', RAZORPAY_API_BASE: `http://localhost:${fakePort}/v1` }, stdio: 'ignore', detached: true });
  await waitForServer();

  const email = `billing-${stamp}@example.invalid`;
  const [u] = await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Billing Test',${email},true,true,'INFLUENCER') RETURNING user_id`;
  userId = Number(u.user_id);
  await db`INSERT INTO user_roles (user_id,role) VALUES (${userId},'INFLUENCER') ON CONFLICT DO NOTHING`.catch(() => {});
  const key = new TextEncoder().encode(process.env.JWT_SECRET); const alg = key.length >= 64 ? 'HS512' : key.length >= 48 ? 'HS384' : 'HS256';
  const token = await new SignJWT({ userId, email, roles: ['INFLUENCER'], activeRole: 'INFLUENCER' }).setProtectedHeader({ alg }).setSubject(email).setIssuedAt().setExpirationTime('15m').sign(key);
  const call = async (path, body, method = body === undefined ? 'GET' : 'POST') => { const r = await fetch(origin + path, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); const j = await r.json().catch(() => ({})); return { status: r.status, data: j.data, error: j.error }; };
  const hook = async (event, sub, payment, eventId = `evt_test${stamp}_${++counter}`, secret = WEBHOOK) => { const raw = JSON.stringify({ event, payload: { subscription: { entity: sub }, ...(payment ? { payment: { entity: payment } } : {}) } }); const r = await fetch(`${origin}/webhooks/razorpay`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-razorpay-signature': sign(secret, raw), 'x-razorpay-event-id': eventId }, body: raw }); return { status: r.status, json: await r.json() }; };

  // Trial: full access, and the Store can be created.
  let billing = (await call('/api/billing')).data;
  assert.equal(billing.enabled, true); assert.equal(billing.reason, 'trial'); assert.equal(billing.hasAccess, true);
  let store = (await call('/api/store', { slug: `billing-${stamp}`, displayName: 'Billing Test' })).data;
  assert.ok(store?.id, 'Store created during the trial');
  // Subscribing during the trial defers the first charge to the trial's end.
  const early = await call('/api/billing/subscribe', { plan: 'yearly' });
  assert.equal(early.status, 200); assert.ok(early.data.firstChargeAt, 'first charge waits for the trial');
  assert.equal(subs.get(early.data.subscriptionId).start_at > Date.now() / 1000, true);
  assert.equal(calls.at(-1).body.plan_id, 'plan_yearly_test');

  // Trial ended: Store edits, publishing and DM automation changes need a plan; unpublishing does not.
  [{ started_at: originalStart }] = await db`SELECT started_at FROM creator_billing_config WHERE id=1`;
  await db`UPDATE creator_billing_config SET started_at=now()-interval '30 days' WHERE id=1`;
  await db`UPDATE users SET created_at=now()-interval '30 days' WHERE user_id=${userId}`;
  await db`DELETE FROM creator_subscriptions WHERE user_id=${userId}`;
  billing = (await call('/api/billing')).data;
  assert.equal(billing.reason, 'trial_ended'); assert.equal(billing.hasAccess, false);
  const locked = await call('/api/store', { version: store.version, document: store.draft }, 'PUT');
  assert.equal(locked.status, 402); assert.equal(locked.error, 'plan_required');
  assert.equal((await call('/api/store/publish', { version: store.version, publish: true })).status, 402);
  assert.equal((await call('/api/store/publish', { version: store.version, publish: false })).status, 200, 'taking a Store offline never needs a plan');
  store = (await call('/api/store')).data;
  assert.equal((await call('/api/automation/instagram/automations', {})).status, 402, 'new DM automations need a plan');
  assert.equal((await call('/api/automation/instagram/automations/00000000-0000-4000-8000-000000000000/enabled', { enabled: true }, 'PATCH')).status, 402);
  assert.equal((await call('/api/automation/instagram/automations/00000000-0000-4000-8000-000000000000/enabled', { enabled: false }, 'PATCH')).status, 404, 'switching off is never locked');

  // Checkout: start, reject a forged signature, accept Razorpay's.
  const started = await call('/api/billing/subscribe', { plan: 'monthly' });
  assert.equal(started.status, 200); assert.equal(started.data.keyId, KEY); assert.equal(started.data.firstChargeAt, null);
  const subId = started.data.subscriptionId;
  assert.equal((await call('/api/billing/subscribe', { plan: 'monthly' })).data.subscriptionId, subId, 'an unpaid checkout is reused');
  const payId = `pay_test${stamp}`;
  assert.equal((await call('/api/billing/confirm', { paymentId: payId, subscriptionId: subId, signature: 'a'.repeat(64) })).status, 400);
  const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400;
  Object.assign(subs.get(subId), { status: 'active', current_end: periodEnd });
  const confirmed = await call('/api/billing/confirm', { paymentId: payId, subscriptionId: subId, signature: sign(SECRET, `${payId}|${subId}`) });
  assert.equal(confirmed.status, 200); assert.equal(confirmed.data.hasAccess, true); assert.equal(confirmed.data.subscription.status, 'active');
  assert.equal((await call('/api/store', { version: store.version, document: store.draft }, 'PUT')).status, 200, 'editing works again');
  assert.equal((await call('/api/billing/subscribe', { plan: 'yearly' })).status, 409, 'no second plan while one is active');

  // Webhooks: signature required, each event applied once, the payment recorded with the paid period.
  const sub = subs.get(subId);
  assert.equal((await hook('subscription.charged', sub, { id: payId, amount: 19900, currency: 'INR', created_at: Math.floor(Date.now() / 1000), status: 'captured' }, `evt_test${stamp}_bad`, 'wrong')).status, 400);
  assert.equal((await hook('subscription.charged', sub, { id: payId, amount: 19900, currency: 'INR', created_at: Math.floor(Date.now() / 1000), status: 'captured' }, `evt_test${stamp}_once`)).json.result, 'applied');
  assert.equal((await hook('subscription.charged', sub, { id: payId, amount: 19900, currency: 'INR', created_at: Math.floor(Date.now() / 1000), status: 'captured' }, `evt_test${stamp}_once`)).json.result, 'duplicate');
  billing = (await call('/api/billing')).data;
  assert.equal(billing.payments.length, 1); assert.equal(billing.payments[0].amount, 19900); assert.equal(billing.payments[0].currency, 'INR');
  assert.equal(new Date(billing.subscription.paidUntil).getTime(), periodEnd * 1000);
  // An out-of-order event cannot move the state backwards: the state is read from Razorpay.
  await hook('subscription.authenticated', { ...sub, status: 'authenticated' });
  assert.equal((await call('/api/billing')).data.subscription.status, 'active');

  // Cancel at the end of the paid period: access continues until then.
  const cancelled = await call('/api/billing/cancel', {});
  assert.equal(cancelled.status, 200); assert.equal(cancelled.data.subscription.cancelAtPeriodEnd, true); assert.equal(cancelled.data.hasAccess, true);
  assert.equal(calls.at(-1).body.cancel_at_cycle_end, 1);
  sub.status = 'cancelled'; await hook('subscription.cancelled', sub);
  await db`UPDATE creator_subscriptions SET paid_until=now()-interval '1 day' WHERE user_id=${userId}`;
  billing = (await call('/api/billing')).data;
  assert.equal(billing.reason, 'subscription_ended'); assert.equal(billing.hasAccess, false);

  // Account deletion stops a live mandate and keeps the payment record without the account.
  const again = await call('/api/billing/subscribe', { plan: 'monthly' });
  Object.assign(subs.get(again.data.subscriptionId), { status: 'active', current_end: periodEnd });
  await call('/api/billing/confirm', { paymentId: `${payId}b`, subscriptionId: again.data.subscriptionId, signature: sign(SECRET, `${payId}b|${again.data.subscriptionId}`) });
  const deleted = await fetch(`${origin}/api/account`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } });
  assert.equal(deleted.status, 204);
  assert.equal(subs.get(again.data.subscriptionId).status, 'cancelled', 'Razorpay mandate cancelled immediately');
  const [kept] = await db`SELECT user_id FROM creator_billing_payments WHERE provider_payment_id=${payId}`;
  assert.equal(kept.user_id, null, 'payment record kept without the account');
  await db`DELETE FROM creator_billing_payments WHERE provider_payment_id=${payId}`;
  userId = undefined;

  // Without Razorpay settings, billing is off and nothing is locked (the main test server).
  if (process.env.TEST_BASE_URL) {
    const plain = await fetch(`${process.env.TEST_BASE_URL}/api/billing`, { headers: { authorization: `Bearer ${token}` } });
    assert.ok([200, 404].includes(plain.status));
  }
  const rls = await db`SELECT count(*)::int AS n FROM pg_class WHERE relname IN ('creator_subscriptions','creator_billing_payments','creator_billing_events','creator_billing_config') AND relrowsecurity`;
  assert.equal(rls[0].n, 4, 'RLS is on for billing tables');
  console.log('PASS: Billing: trial, plan lock (Store/publish/DM, unpublish and switch-off allowed), deferred first charge, checkout signature, webhook signature and idempotency, out-of-order safety, cancel at period end, account deletion cancels the mandate and keeps payment records, RLS.');
} finally {
  if (originalStart) await db`UPDATE creator_billing_config SET started_at=${originalStart} WHERE id=1`;
  if (userId) await db`DELETE FROM users WHERE user_id=${userId}`;
  await db`DELETE FROM creator_billing_events WHERE event_id LIKE ${`evt_test${stamp}_%`}`;
  await db.end();
  if (server) try { process.kill(-server.pid); } catch {}
  fake.close();
}
