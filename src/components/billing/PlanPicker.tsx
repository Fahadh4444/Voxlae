'use client';
import Link from 'next/link';
import { useState } from 'react';
import { confirmSubscription, startSubscription } from '@/api/billing';
import { BILLING_PLANS, firstChargeAt, formatRupees, yearlyPerMonth, PLAN_FEATURES, type BillingPlan } from '@/domains/billing/plans';
import { useBilling, longDate } from '@/context/BillingContext';
import { useUser } from '@/context/UserContext';
import { openSubscriptionCheckout } from './razorpayCheckout';
import '@/styles/components/Billing.css';

/** Monthly/yearly choice and Razorpay Checkout. Used in Account → Billing and when the trial has ended. */
export default function PlanPicker({ heading = 'Voxlae Creator' }: { heading?: string }) {
  const { status, setStatus } = useBilling();
  const { user } = useUser();
  const [plan, setPlan] = useState<BillingPlan>('yearly');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // When the first payment would be taken if they subscribed now: the end of the trial or paid period.
  const firstCharge = status ? firstChargeAt(status.trialEndsAt, status.subscription?.paidUntil ?? null) : null;
  const option = BILLING_PLANS[plan];
  const every = `every ${option.period}`;
  const subscribe = async () => {
    setBusy(true); setProblem(null); setDone(null);
    try {
      const started = await startSubscription(plan);
      const description = started.firstChargeAt
        ? `Voxlae Creator · ${formatRupees(started.amount)}/${option.period} from ${longDate(started.firstChargeAt)}`
        : `Voxlae Creator · ${option.label}`;
      const response = await openSubscriptionCheckout({ keyId: started.keyId, subscriptionId: started.subscriptionId, description, name: user?.name, email: user?.email });
      if (!response) return;
      setStatus(await confirmSubscription({ paymentId: response.razorpay_payment_id, subscriptionId: response.razorpay_subscription_id, signature: response.razorpay_signature }));
      setDone(started.firstChargeAt ? `You’re subscribed. Your first payment of ${formatRupees(started.amount)} is on ${longDate(started.firstChargeAt)}, then ${every}.` : 'You’re subscribed. Thank you for supporting Voxlae!');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'We couldn’t start the payment. Try again.');
    } finally { setBusy(false); }
  };
  return <div className="bl-picker">
    <div className="bl-picker__head"><h3>{heading}</h3><p>Everything in Voxlae, for one price.</p></div>
    <fieldset className="bl-plans">
      <legend className="ws-sr-only">Billing period</legend>
      {(['monthly', 'yearly'] as BillingPlan[]).map(id => {
        const option = BILLING_PLANS[id];
        return <label key={id} className="bl-plan">
          <input type="radio" name="billing-plan" value={id} checked={plan === id} onChange={() => setPlan(id)} disabled={busy} />
          <span className="bl-plan__label">{option.label}{id === 'yearly' && <em>2 months free</em>}</span>
          <span className="bl-plan__price"><strong>{formatRupees(option.amount)}</strong>/{option.period}</span>
          <span className="bl-plan__note">{id === 'yearly' ? `About ${formatRupees(yearlyPerMonth())}/month, billed yearly.` : option.note}</span>
        </label>;
      })}
    </fieldset>
    <ul className="bl-features">{PLAN_FEATURES.map(feature => <li key={feature}>{feature}</li>)}</ul>
    {problem && <p className="bl-message bl-message--error" role="alert">{problem}</p>}
    {done && <p className="bl-message bl-message--success" role="status">{done}</p>}
    {!done && <>
      <dl className="bl-schedule" aria-label="When you pay">
        {firstCharge ? <>
          <div><dt>Today</dt><dd>Razorpay takes a small amount to set up automatic payments and refunds it automatically.</dd></div>
          <div><dt>From {longDate(firstCharge)}</dt><dd>{formatRupees(option.amount)}, then {every}. Cancel before {longDate(firstCharge)} and you pay nothing.</dd></div>
        </> : <div><dt>Today</dt><dd>{formatRupees(option.amount)}, then {every}.</dd></div>}
      </dl>
      <button type="button" className="ws-button ws-button--primary bl-subscribe" onClick={subscribe} disabled={busy}>{busy ? 'Opening secure checkout…' : `Subscribe · ${formatRupees(option.amount)}/${option.period}`}</button>
    </>}
    <p className="bl-fine">
      Prices include applicable taxes. Payments are processed securely by Razorpay (UPI, cards, netbanking). Razorpay’s checkout shows a final date years away: that is how long the plan can renew at most, not a commitment. Cancel anytime from Account → Billing. See our <Link href="/refund-policy">refund policy</Link>.
    </p>
  </div>;
}
