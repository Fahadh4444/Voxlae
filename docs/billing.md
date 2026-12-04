# Voxlae Creator billing (Razorpay Subscriptions)

Status: **live since 5 December 2026 (02:47 IST)**; released the same night with test keys first ([release record](releases/2026-12-05.md)). Founder decisions are recorded in [PROJECT_MEMORY.md](../PROJECT_MEMORY.md).

## What creators get

- One plan, **Voxlae Creator**: ₹199/month or ₹1,990/year, including applicable taxes (`src/domains/billing/plans.ts`).
- **14-day free trial**, no payment method. It counts from sign-up, or from the billing rollout (`creator_billing_config.started_at`) for older accounts.
- After the trial (or a lapsed plan):
  - Still open: the public Store, Overview, Account and Admin.
  - Need a plan (API answers `402 plan_required`; the workspace shows "Choose a plan"):
    - Store create/save/publish, photo upload and address change
    - creating or editing DM automations, and switching one on
    - the tools
  - Always allowed: unpublishing a Store and switching an automation off.
  - Existing DM automations keep running. The DM engine was not changed.
- Admins (`ADMIN_EMAILS`) always have access.
- **Billing is off until Razorpay is configured.** Without the settings below, nothing is locked and Account → Billing says plans open soon. The code can therefore ship before the keys exist.

## Flow

1. Account → Billing (or the plan gate) → monthly/yearly → `POST /api/billing/subscribe`.
   - The server creates a Razorpay subscription (`total_count` 120 months or 10 years) and stores it in `creator_subscriptions` (one row per creator).
   - During a trial or a paid period, `start_at` is set to the end of it, so the first charge waits.
   - An unpaid checkout for the same plan is reused.
2. Razorpay Checkout (`checkout.js`, loaded on demand) collects UPI AutoPay, card or netbanking.
3. `POST /api/billing/confirm` checks `HMAC_SHA256(payment_id|subscription_id, key_secret)`, then reads the subscription from Razorpay.
4. `POST /webhooks/razorpay` receives `subscription.*` events.
   - It verifies `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET` and applies each `x-razorpay-event-id` once (`creator_billing_events`).
   - It re-reads the subscription from Razorpay, so out-of-order events cannot move it backwards.
   - On `subscription.charged` (a captured payment), it extends `paid_until` and records the payment in `creator_billing_payments`.
5. `POST /api/billing/cancel` cancels at the end of the cycle; a subscription that has not charged yet is cancelled immediately. Access continues until `paid_until`.
6. **Account deletion** cancels any live mandate first. If Razorpay can't be reached, the account is not deleted and the creator is asked to retry. Payment records are kept with `user_id` cleared, because they are financial records.

Access rule: admin, billing off, `paid_until` in the future, an active trial, or Razorpay state `active`/`pending`/`authenticated` (grace while Razorpay retries a payment).

## Settings (Workers secrets / `.env.local`)

| Name | Value |
| --- | --- |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | API keys of the **Voxlae** Razorpay account (test keys locally) |
| `RAZORPAY_PLAN_MONTHLY` | Plan ID: period `monthly`, interval 1, ₹199 (19900 paise) |
| `RAZORPAY_PLAN_YEARLY` | Plan ID: period `yearly`, interval 1, ₹1,990 (199000 paise) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret of the webhook at `https://voxlae.com/webhooks/razorpay`, events `subscription.*` |

`RAZORPAY_API_BASE` exists only for tests (fake Razorpay).

## Public pages for Razorpay review

`/pricing`, `/about`, `/contact`, `/refund-policy`, `/shipping-policy`, plus updated `/terms` and `/privacy`. All are linked from the footer's Company column and listed in the sitemap.
- **Refunds:** full refund within 7 days of the first payment on a plan; mistaken or duplicate charges always refunded; other renewals not refundable.
- **Contact:** email only, at the founder's request (support@, contact@, info@ are aliases). Razorpay may still ask for the legal name and operating address shown during KYC.

## Release steps

1. **Done 5 December 2026 (test mode).** The new Voxlae Razorpay account exists, separate from the founder's two other Razorpay accounts, which were not changed. In test mode it has:
   - test keys (no IP allowlist)
   - both plans
   - the webhook at `https://voxlae.com/webhooks/razorpay`, all 10 `subscription.*` events, alerts to support@
   - the values in `.env.local`

   A real test checkout passed. Until the deploy, `voxlae.com/webhooks/razorpay` answers 404, so test deliveries fail. If Razorpay has disabled the webhook by then, re-enable it after deploying.
2. **Done 5 December:** V53–V55 applied in production.
3. **Done 5 December:** five settings added as Workers secrets (test keys), then deployed.
4. **Done 5 December (02:47 IST):** after Razorpay approved the website and KYC:
   - switch to live keys
   - recreate the plans in live mode (plan IDs differ between modes)
   - recreate the webhook

## Tests

- `scripts/test-store-billing.mjs` (part of `pnpm test:integration`) starts its own server against a fake Razorpay API. It covers:
  - trial and the plan lock
  - the deferred first charge
  - checkout signatures
  - webhook signature and idempotency
  - out-of-order events
  - cancellation
  - account deletion
  - RLS
- **Real test-mode Checkout verified on 5 December 2026** with Ego Lite against a local production build and the real Razorpay test API:
  - The monthly plan opened Checkout with a ₹5 refundable authorisation and ₹199/month from the trial end.
  - A Visa test card with a test OTP passed. (Test Mastercard 5267… is refused as "not eligible for recurring".)
  - `/api/billing/confirm` stored `authenticated`, with no `paid_until` and no payment row.
  - Cancel stopped the subscription immediately on Razorpay, and Razorpay refunded the ₹5 itself.
- Not yet verified: UPI AutoPay, a real renewal charge and webhook delivery to the deployed site. All need the deploy; live mode also needs KYC.
