'use client';
import Link from 'next/link';
import { useState } from 'react';
import { cancelSubscription } from '@/api/billing';
import { BILLING_PLANS, formatRupees } from '@/domains/billing/plans';
import { daysUntil, longDate, useBilling } from '@/context/BillingContext';
import PlanPicker from './PlanPicker';
import '@/styles/components/Billing.css';

/** Account → Billing: trial or plan status, cancel, and payment history. */
export default function BillingPanel() {
  const { status, failed, refresh, setStatus } = useBilling();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!status) return <section className="ac-panel">{failed
    ? <div className="ac-inline-error" role="alert"><span>We couldn’t load your plan.</span><button type="button" onClick={() => void refresh()}>Try again</button></div>
    : <p className="ac-muted" role="status">Loading your plan…</p>}</section>;

  const sub = status.subscription;
  const live = sub && ['authenticated', 'active', 'pending'].includes(sub.status);
  const cancel = async () => {
    setBusy(true); setProblem(null);
    try { setStatus(await cancelSubscription()); setConfirming(false); }
    catch (error) { setProblem(error instanceof Error ? error.message : 'We couldn’t cancel your plan. Try again.'); }
    finally { setBusy(false); }
  };
  let summary: { title: string; text: string };
  if (status.reason === 'admin') summary = { title: 'Admin access', text: 'Admins have full access without a plan.' };
  else if (!status.enabled) summary = { title: 'Plans open soon', text: 'Paid plans aren’t switched on yet, so everything in Voxlae is open for now.' };
  else if (live && sub.cancelAtPeriodEnd) summary = { title: 'Cancelled', text: `You won’t be charged again. You keep access until ${sub.paidUntil ? longDate(sub.paidUntil) : 'the end of your paid period'}.` };
  else if (sub?.status === 'authenticated') summary = { title: `Voxlae Creator · ${BILLING_PLANS[sub.plan].label}`, text: status.nextChargeAt ? `Your plan is set up. Your first payment of ${formatRupees(BILLING_PLANS[sub.plan].amount)} is on ${longDate(status.nextChargeAt)}, then every ${BILLING_PLANS[sub.plan].period}.` : 'Your plan is set up. Your first payment is being processed.' };
  else if (sub?.status === 'pending') summary = { title: 'Payment didn’t go through', text: 'Your latest renewal failed. Razorpay will retry automatically over the next few days; make sure your UPI mandate or card is still valid. You keep access meanwhile.' };
  else if (sub?.status === 'active') summary = { title: `Voxlae Creator · ${BILLING_PLANS[sub.plan].label}`, text: `${formatRupees(BILLING_PLANS[sub.plan].amount)} per ${BILLING_PLANS[sub.plan].period}.${sub.paidUntil ? ` Renews on ${longDate(sub.paidUntil)}.` : ''}` };
  else if (status.reason === 'trial') summary = { title: `Free trial · ${daysUntil(status.trialEndsAt)} day${daysUntil(status.trialEndsAt) === 1 ? '' : 's'} left`, text: `Your trial ends on ${longDate(status.trialEndsAt)}. Your Store stays online afterwards, but editing it and creating DM automations need a plan.` };
  else if (status.reason === 'subscribed' && sub?.paidUntil) summary = { title: 'Paid period active', text: `You have access until ${longDate(sub.paidUntil)}.` };
  else summary = { title: status.reason === 'subscription_ended' ? 'Your plan has ended' : 'Your free trial has ended', text: 'Your Store is still online. Choose a plan to edit it, run new DM automations and use the tools.' };
  const canSubscribe = status.enabled && status.reason !== 'admin' && (!live || sub?.cancelAtPeriodEnd);

  return <>
    <section className="ac-panel" aria-labelledby="billing-summary-title">
      <div className="ac-panel-heading"><div><h2 id="billing-summary-title">{summary.title}</h2><p>{summary.text}</p></div></div>
      {live && !sub.cancelAtPeriodEnd && status.nextChargeAt && <div className="ac-row ac-row--first">
        <div><strong>Next payment</strong><p>{formatRupees(BILLING_PLANS[sub.plan].amount)} on {longDate(status.nextChargeAt)}, taken automatically by Razorpay.</p></div>
      </div>}
      {live && !sub.cancelAtPeriodEnd && <div className={status.nextChargeAt ? 'ac-row' : 'ac-row ac-row--first'}>
        <div><strong>Cancel plan</strong><p>{sub.status === 'authenticated' ? `Nothing has been charged yet, so cancelling stops the plan now${status.nextChargeAt ? ` and nothing is taken on ${longDate(status.nextChargeAt)}` : ''}.` : 'Stops future payments. You keep access until the end of the period you’ve paid for.'}</p></div>
        {confirming
          ? <span className="bl-confirm"><button type="button" className="ac-button" onClick={() => setConfirming(false)} disabled={busy}>Keep plan</button><button type="button" className="ac-button ac-button--danger" onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button></span>
          : <button type="button" className="ac-button" onClick={() => setConfirming(true)}>Cancel plan</button>}
      </div>}
      {problem && <p className="bl-message bl-message--error" role="alert">{problem}</p>}
      {canSubscribe && <PlanPicker heading={live ? 'Subscribe again' : 'Voxlae Creator'} />}
    </section>
    {status.payments.length > 0 && <section className="ac-panel" aria-labelledby="billing-history-title">
      <div className="ac-panel-heading"><div><h2 id="billing-history-title">Payments</h2><p>Payments to Voxlae for your plan. Razorpay emails a receipt for each one.</p></div></div>
      <div className="bl-table-wrap"><table className="bl-table">
        <thead><tr><th scope="col">Date</th><th scope="col">Plan</th><th scope="col">Amount</th><th scope="col">Payment ID</th></tr></thead>
        <tbody>{status.payments.map(payment => <tr key={payment.id}><td>{longDate(payment.paidAt)}</td><td>{BILLING_PLANS[payment.plan].label}</td><td>{payment.currency === 'INR' ? formatRupees(payment.amount) : `${(payment.amount / 100).toFixed(2)} ${payment.currency}`}</td><td><code>{payment.id}</code></td></tr>)}</tbody>
      </table></div>
    </section>}
    <p className="bl-fine bl-fine--page">Questions about billing or a refund? Email <a href="mailto:support@voxlae.com">support@voxlae.com</a>. Read the <Link href="/refund-policy">refund and cancellation policy</Link>.</p>
  </>;
}
