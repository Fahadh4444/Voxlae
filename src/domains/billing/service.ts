import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { isAdminEmail } from '@/domains/identity/access';
import { BILLING_PLANS, TRIAL_DAYS, firstChargeAt, type BillingPlan, type BillingStatus } from './plans';
import { hmacHex, razorpay, razorpayConfig, RazorpayError, sameHex, type RazorpaySubscription } from './razorpay';

/**
 * Voxlae Creator subscriptions (decided 5 December 2026):
 *  - 14-day trial from sign-up, or from the billing rollout for older accounts. No card needed.
 *  - Afterwards the public Store stays online, but editing the Store, creating or switching on DM
 *    automations and the tools need an active plan. Existing DM automations are not paused.
 *  - Nothing is locked until Razorpay is configured, so the code can ship before the keys exist.
 *  - Admins (ADMIN_EMAILS) always have access.
 */
export class BillingError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); this.name = 'BillingError'; }
}
/** Thrown by requirePlanAccess; routes answer 402 so the workspace can show the plans. */
export class PlanRequiredError extends BillingError {
  constructor() { super('plan_required', 'Your free trial has ended. Choose a plan to keep editing.', 402); }
}

/** Razorpay states in which the creator keeps access (pending: a renewal is being retried). */
const ACCESS_STATES = new Set(['active', 'pending', 'authenticated']);
/** States that still have a live mandate in Razorpay and would charge again. */
const LIVE_STATES = new Set(['created', 'authenticated', 'active', 'pending', 'halted', 'paused']);
const CYCLES: Record<BillingPlan, number> = { monthly: 120, yearly: 10 };

type Row = { [key: string]: unknown; plan: BillingPlan; status: string; provider_subscription_id: string; paid_until: string | null; cancel_at_period_end: boolean };
const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);

async function trialEndsAt(userId: number) {
  const [row] = await db.execute<{ [key: string]: unknown; ends: string }>(sql`
    SELECT greatest(u.created_at, c.started_at) + make_interval(days => ${TRIAL_DAYS}::int) AS ends
    FROM users u CROSS JOIN creator_billing_config c WHERE u.user_id=${userId}`);
  if (!row) throw new BillingError('not_found', 'Account not found.', 404);
  return new Date(row.ends);
}
async function subscriptionRow(userId: number) {
  const [row] = await db.execute<Row>(sql`SELECT plan,status,provider_subscription_id,paid_until,cancel_at_period_end FROM creator_subscriptions WHERE user_id=${userId}`);
  return row ?? null;
}

export async function getBillingStatus(userId: number, email: string | null | undefined): Promise<BillingStatus> {
  const [trialEnd, row, payments] = await Promise.all([
    trialEndsAt(userId),
    subscriptionRow(userId),
    db.execute<{ [key: string]: unknown; provider_payment_id: string; plan: BillingPlan; amount: number; currency: string; paid_at: string }>(sql`
      SELECT provider_payment_id,plan,amount,currency,paid_at FROM creator_billing_payments WHERE user_id=${userId} ORDER BY paid_at DESC LIMIT 24`),
  ]);
  const now = Date.now();
  const enabled = Boolean(razorpayConfig());
  const paidUntil = row?.paid_until ? new Date(row.paid_until).getTime() : 0;
  const reason: BillingStatus['reason'] = isAdminEmail(email) ? 'admin'
    : !enabled ? 'not_enabled'
    : paidUntil > now ? 'subscribed'
    : trialEnd.getTime() > now ? 'trial'
    : row && ACCESS_STATES.has(row.status) ? (row.status === 'active' ? 'subscribed' : 'grace')
    : row && paidUntil ? 'subscription_ended' : 'trial_ended';
  const nextChargeAt = !row || row.cancel_at_period_end ? null
    : row.status === 'authenticated' ? firstChargeAt(trialEnd.getTime(), row.paid_until ? iso(row.paid_until) : null, now)
    : row.status === 'active' && paidUntil > now ? iso(row.paid_until)
    : null;
  return {
    enabled,
    hasAccess: !['trial_ended', 'subscription_ended'].includes(reason),
    reason,
    trialEndsAt: trialEnd.toISOString(),
    nextChargeAt,
    subscription: row ? { plan: row.plan, status: row.status, paidUntil: iso(row.paid_until), cancelAtPeriodEnd: row.cancel_at_period_end } : null,
    payments: payments.map(payment => ({ id: payment.provider_payment_id, plan: payment.plan, amount: Number(payment.amount), currency: payment.currency.trim(), paidAt: iso(payment.paid_at)! })),
  };
}

/** Call before any change that needs a plan (Store edits, DM automations). */
export async function requirePlanAccess(userId: number, email: string | null | undefined) {
  if (isAdminEmail(email) || !razorpayConfig()) return;
  if (!(await getBillingStatus(userId, email)).hasAccess) throw new PlanRequiredError();
}

/** Creates (or reuses) a Razorpay subscription for Checkout. The first charge waits for the trial or paid period to end. */
export async function startSubscription(userId: number, plan: BillingPlan) {
  const config = razorpayConfig();
  if (!config) throw new BillingError('billing_unavailable', 'Payments aren’t set up yet. Please try again later.', 503);
  const row = await subscriptionRow(userId);
  if (row && ACCESS_STATES.has(row.status) && !row.cancel_at_period_end) throw new BillingError('already_subscribed', 'You already have an active plan.', 409);
  const firstCharge = firstChargeAt((await trialEndsAt(userId)).getTime(), row?.paid_until ? iso(row.paid_until) : null);
  if (row?.status === 'created' && row.plan === plan) {
    const existing = await razorpay.getSubscription(row.provider_subscription_id).catch(() => null);
    if (existing?.status === 'created') return checkoutDetails(config.keyId, plan, existing.id, firstCharge);
  }
  const subscription = await razorpay.createSubscription({
    plan_id: config.plans[plan],
    total_count: CYCLES[plan],
    ...(firstCharge ? { start_at: Math.floor(new Date(firstCharge).getTime() / 1000) } : {}),
    notes: { voxlae_user_id: String(userId) },
  });
  await db.execute(sql`
    INSERT INTO creator_subscriptions (user_id,plan,status,provider_subscription_id) VALUES (${userId},${plan},'created',${subscription.id})
    ON CONFLICT (user_id) DO UPDATE SET plan=EXCLUDED.plan,status='created',provider_subscription_id=EXCLUDED.provider_subscription_id,cancel_at_period_end=false,updated_at=now()`);
  return checkoutDetails(config.keyId, plan, subscription.id, firstCharge);
}
function checkoutDetails(keyId: string, plan: BillingPlan, subscriptionId: string, firstChargeAt: string | null = null) {
  return { keyId, subscriptionId, plan, amount: BILLING_PLANS[plan].amount, firstChargeAt };
}

/** Applies Razorpay's current view of a subscription. A payment, when given, extends the paid period. */
async function applySubscription(subscription: RazorpaySubscription, payment?: { id: string; amount: number; currency: string; created_at: number; status?: string }) {
  const known = new Set(['created', 'authenticated', 'active', 'pending', 'halted', 'cancelled', 'completed', 'expired', 'paused']);
  if (!known.has(subscription.status)) return;
  const [row] = await db.execute<{ [key: string]: unknown; user_id: number; plan: BillingPlan }>(sql`
    UPDATE creator_subscriptions SET status=${subscription.status},updated_at=now(),
      cancel_at_period_end = CASE WHEN ${subscription.status} IN ('cancelled','completed','expired') THEN false ELSE cancel_at_period_end END
    WHERE provider_subscription_id=${subscription.id} RETURNING user_id,plan`);
  if (!row || !payment || (payment.status && payment.status !== 'captured') || !subscription.current_end) return;
  await db.execute(sql`UPDATE creator_subscriptions SET paid_until=greatest(coalesce(paid_until,'epoch'),to_timestamp(${subscription.current_end})) WHERE provider_subscription_id=${subscription.id}`);
  if (payment.amount > 0) await db.execute(sql`
    INSERT INTO creator_billing_payments (provider_payment_id,user_id,provider_subscription_id,plan,amount,currency,paid_at)
    VALUES (${payment.id},${row.user_id},${subscription.id},${row.plan},${payment.amount},${payment.currency},to_timestamp(${payment.created_at}))
    ON CONFLICT (provider_payment_id) DO NOTHING`);
}

/** Checks the signature Razorpay Checkout returns, then reads the subscription from Razorpay itself. */
export async function confirmCheckout(userId: number, input: { paymentId: string; subscriptionId: string; signature: string }) {
  const config = razorpayConfig();
  if (!config) throw new BillingError('billing_unavailable', 'Payments aren’t set up yet.', 503);
  const row = await subscriptionRow(userId);
  if (!row || row.provider_subscription_id !== input.subscriptionId) throw new BillingError('not_found', 'We couldn’t find this checkout. Please try again.', 404);
  const expected = await hmacHex(config.keySecret, `${input.paymentId}|${input.subscriptionId}`);
  if (!sameHex(expected, input.signature)) throw new BillingError('invalid_signature', 'We couldn’t confirm this payment. If you were charged, contact support@voxlae.com.', 400);
  const subscription = await razorpay.getSubscription(input.subscriptionId);
  // The paid period is extended by the subscription.charged webhook, which carries the payment.
  await applySubscription(subscription);
}

/** Cancels at the end of the paid period; a subscription that has not charged yet is cancelled now. */
export async function cancelSubscription(userId: number) {
  const row = await subscriptionRow(userId);
  if (!row || !LIVE_STATES.has(row.status) || row.cancel_at_period_end) throw new BillingError('no_subscription', 'You don’t have a plan to cancel.', 404);
  const charged = row.status === 'active' || row.status === 'pending';
  const subscription = await razorpay.cancelSubscription(row.provider_subscription_id, charged);
  await db.execute(sql`UPDATE creator_subscriptions SET status=${subscription.status},cancel_at_period_end=${charged && subscription.status !== 'cancelled'},updated_at=now() WHERE user_id=${userId}`);
}

/** Before an account is deleted: stop any mandate so Razorpay never charges a deleted account. */
export async function cancelSubscriptionForDeletion(userId: number) {
  const row = await subscriptionRow(userId);
  if (!row || !LIVE_STATES.has(row.status) || !razorpayConfig()) return;
  try { await razorpay.cancelSubscription(row.provider_subscription_id, false); }
  catch (error) {
    if (error instanceof RazorpayError && error.status === 400) return; // already cancelled or never authorised
    throw new BillingError('billing_unavailable', 'We couldn’t cancel your plan, so your account wasn’t deleted. Please try again.', 503);
  }
}

type WebhookPayload = { event?: string; payload?: { subscription?: { entity?: RazorpaySubscription }; payment?: { entity?: { id: string; amount: number; currency: string; created_at: number; status?: string } } } };
/** Razorpay webhook: verified with RAZORPAY_WEBHOOK_SECRET, applied once per event id. */
export async function handleRazorpayWebhook(rawBody: string, signature: string | null, eventId: string | null) {
  const secret = razorpayConfig()?.webhookSecret;
  if (!secret) throw new BillingError('billing_unavailable', 'Webhook secret is not configured.', 503);
  if (!signature || !sameHex(await hmacHex(secret, rawBody), signature)) throw new BillingError('invalid_signature', 'Invalid signature.', 400);
  let body: WebhookPayload;
  try { body = JSON.parse(rawBody); } catch { throw new BillingError('invalid_request', 'Invalid JSON.', 400); }
  const event = String(body.event || '').slice(0, 60);
  const entity = body.payload?.subscription?.entity;
  if (!event.startsWith('subscription.') || !entity?.id) return 'ignored';
  const id = (eventId || `${event}:${entity.id}:${body.payload?.payment?.entity?.id || entity.status}`).slice(0, 60);
  const [fresh] = await db.execute(sql`INSERT INTO creator_billing_events (event_id,event) VALUES (${id},${event}) ON CONFLICT DO NOTHING RETURNING event_id`);
  if (!fresh) return 'duplicate';
  try {
    // Events can arrive out of order, so the state comes from Razorpay now, not from the event.
    const current = await razorpay.getSubscription(entity.id).catch(() => entity);
    await applySubscription({ ...current, current_end: current.current_end ?? entity.current_end }, body.payload?.payment?.entity);
    return 'applied';
  } catch (error) {
    await db.execute(sql`DELETE FROM creator_billing_events WHERE event_id=${id}`); // let Razorpay's retry apply it
    throw error;
  }
}
