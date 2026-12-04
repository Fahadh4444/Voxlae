import type { BillingPlan } from './plans';

/**
 * A small Razorpay REST client (no SDK, so it runs the same on Node and Cloudflare Workers).
 * Settings: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, RAZORPAY_PLAN_MONTHLY,
 * RAZORPAY_PLAN_YEARLY. RAZORPAY_API_BASE exists only so tests can point at a local fake.
 */
export type RazorpaySubscription = {
  id: string;
  plan_id: string;
  status: string;
  current_end: number | null;
  ended_at?: number | null;
  notes?: Record<string, string> | unknown[];
};

export function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const plans = { monthly: process.env.RAZORPAY_PLAN_MONTHLY?.trim(), yearly: process.env.RAZORPAY_PLAN_YEARLY?.trim() };
  if (!keyId || !keySecret || !plans.monthly || !plans.yearly) return null;
  return { keyId, keySecret, plans: plans as Record<BillingPlan, string>, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null };
}

export class RazorpayError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = 'RazorpayError'; }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const config = razorpayConfig();
  if (!config) throw new RazorpayError(503, 'Billing is not configured.');
  const base = process.env.RAZORPAY_API_BASE?.trim() || 'https://api.razorpay.com/v1';
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { authorization: `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const json = await response.json().catch(() => null) as (T & { error?: { description?: string } }) | null;
  if (!response.ok || !json) throw new RazorpayError(response.status, json?.error?.description || `Razorpay request failed (${response.status}).`);
  return json;
}

export const razorpay = {
  createSubscription: (input: { plan_id: string; total_count: number; start_at?: number; notes: Record<string, string> }) =>
    call<RazorpaySubscription>('POST', '/subscriptions', { ...input, quantity: 1, customer_notify: 1 }),
  getSubscription: (id: string) => call<RazorpaySubscription>('GET', `/subscriptions/${encodeURIComponent(id)}`),
  cancelSubscription: (id: string, atCycleEnd: boolean) =>
    call<RazorpaySubscription>('POST', `/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: atCycleEnd ? 1 : 0 }),
};

const encoder = new TextEncoder();
/** Hex HMAC-SHA256, with Web Crypto so it works on Workers. */
export async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
  return Array.from(signature, byte => byte.toString(16).padStart(2, '0')).join('');
}
/** Constant-time comparison of two hex strings. */
export function sameHex(a: string, b: string) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index++) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}
