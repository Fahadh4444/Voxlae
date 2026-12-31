'use client';
import Link from 'next/link';
import { daysUntil, useBilling } from '@/context/BillingContext';
import PlanPicker from './PlanPicker';
import '@/styles/components/Billing.css';

/** Workspace areas that need a plan once the trial has ended. Overview, Account and Admin stay open. */
export const PLAN_AREAS = ['/influencer/store', '/influencer/automations', '/influencer/tools'];
/** Free inside a plan area: the tools list and changeable links, whose printed QR codes must stay editable. */
const FREE_AREAS = ['/influencer/tools', '/influencer/tools/changeable-links'];
export const needsPlan = (pathname: string) => PLAN_AREAS.some(area => pathname.startsWith(area)) && !FREE_AREAS.includes(pathname);

/** Shown instead of the Store editor, DM and tools when the trial or plan has ended. */
export function PlanGate() {
  const { status } = useBilling();
  const ended = status?.reason === 'subscription_ended';
  return <section className="bl-gate" aria-labelledby="plan-gate-title">
    <span className="bl-gate__eyebrow">{ended ? 'Plan ended' : 'Trial ended'}</span>
    <h1 id="plan-gate-title">{ended ? 'Your plan has ended' : 'Your free trial has ended'}</h1>
    <p>Your Store is still online and your existing Instagram DM automations keep running. Choose a plan to edit your Store, create or switch on automations and use the tools.</p>
    <PlanPicker />
    <p className="bl-fine">Not ready yet? You can still use <Link href="/influencer/tools/changeable-links">changeable links</Link>, <Link href="/influencer/dashboard">see your overview</Link> or manage your <Link href="/account">account</Link>.</p>
  </section>;
}

/** Slim notice above the workspace during the trial or when a renewal failed. */
export function PlanNotice() {
  const { status } = useBilling();
  if (!status?.enabled) return null;
  const sub = status.subscription;
  if (sub?.status === 'pending') return <div className="bl-notice bl-notice--warning" role="status">Your last plan payment didn’t go through. Razorpay will retry it. <Link href="/account?tab=billing">Check billing</Link></div>;
  if (status.reason !== 'trial' || (sub && ['authenticated', 'active'].includes(sub.status))) return null;
  const days = daysUntil(status.trialEndsAt);
  return <div className={`bl-notice${days <= 3 ? ' bl-notice--warning' : ''}`} role="status">
    <span>Free trial · <strong>{days} day{days === 1 ? '' : 's'} left</strong></span>
    <Link href="/account?tab=billing">Choose a plan</Link>
  </div>;
}
