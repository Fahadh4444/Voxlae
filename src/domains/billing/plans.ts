/**
 * The Voxlae Creator plan. Browser-safe: the pricing page, the Billing tab and the server share it.
 * Amounts are in paise and include applicable taxes.
 */
export const TRIAL_DAYS = 14;
export type BillingPlan = 'monthly' | 'yearly';
export const BILLING_PLANS: Record<BillingPlan, { label: string; amount: number; period: string; note: string }> = {
  monthly: { label: 'Monthly', amount: 19900, period: 'month', note: 'Billed every month. Cancel anytime.' },
  yearly: { label: 'Yearly', amount: 199000, period: 'year', note: 'Billed once a year. Two months free.' },
};
/** What the Creator plan includes today. Keep this to features that actually exist. */
export const PLAN_FEATURES = [
  'Your Store at voxlae.com/s/your-name, with 24 themes and desktop layouts',
  'Links, recommendations, digital products and 1:1 sessions on your Store',
  'Instagram comment-to-DM automations',
  'Store analytics: visits, clicks, top content and sources',
  'Caption keyword builder and engagement-rate calculator',
] as const;
/** Planned fee on sales once in-Store checkout launches. Not charged today. */
export const PLANNED_SALES_COMMISSION_PERCENT = 3;

/** Yearly price per month, rounded to whole rupees. */
export const yearlyPerMonth = () => Math.round(BILLING_PLANS.yearly.amount / 1200) * 100;
export const formatRupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: paise % 100 ? 2 : 0 })}`;

/**
 * When a new subscription takes its first payment: the end of the trial or of the paid period,
 * or null when that is already past (Razorpay then charges at checkout). The server sends the same
 * moment to Razorpay as `start_at`, so the pages and Razorpay agree.
 */
export function firstChargeAt(trialEndsAt: string | number, paidUntil: string | number | null, now = Date.now()): string | null {
  const start = Math.max(new Date(trialEndsAt).getTime(), paidUntil ? new Date(paidUntil).getTime() : 0);
  return start > now + 60_000 ? new Date(start).toISOString() : null;
}

/** Billing status the workspace receives. */
export type BillingStatus = {
  /** False until Razorpay keys and plans are configured; then nothing is locked. */
  enabled: boolean;
  hasAccess: boolean;
  reason: 'admin' | 'not_enabled' | 'trial' | 'subscribed' | 'grace' | 'trial_ended' | 'subscription_ended';
  trialEndsAt: string;
  /** Next automatic payment of a live, uncancelled plan; null when none is scheduled. */
  nextChargeAt: string | null;
  subscription: null | {
    plan: BillingPlan;
    status: string;
    paidUntil: string | null;
    cancelAtPeriodEnd: boolean;
  };
  payments: { id: string; plan: BillingPlan; amount: number; currency: string; paidAt: string }[];
};
