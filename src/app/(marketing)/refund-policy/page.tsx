import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import { BILLING_PLANS, formatRupees, TRIAL_DAYS } from '@/domains/billing/plans';

export const metadata: Metadata = {
  title: { absolute: 'Refund & Cancellation Policy — Voxlae' },
  description: 'How cancelling a Voxlae plan works, when you can get a refund, and how long refunds take.',
  alternates: { canonical: '/refund-policy' },
};

export default function Page() {
  return <LegalPage title="Refund & Cancellation Policy" updated="December 5, 2026">
    <section className="privacy-section">
      <h2>1. What this policy covers</h2>
      <p>This policy applies to payments you make to Voxlae (operated by Kasala Fahadh, sole proprietor) for a Voxlae Creator plan ({formatRupees(BILLING_PLANS.monthly.amount)} per month or {formatRupees(BILLING_PLANS.yearly.amount)} per year, including applicable taxes). Payments are processed by our payment partner, Razorpay.</p>
      <p>It does not cover products or sessions that creators sell on their own Voxlae Store. Those purchases are made on the creator’s own checkout or booking page, and refunds for them are handled by that creator under their own terms.</p>
    </section>
    <section className="privacy-section">
      <h2>2. Free trial</h2>
      <p>New accounts get a {TRIAL_DAYS}-day free trial. You don’t need to add a payment method to start it, and nothing is charged during the trial. If you subscribe during your trial, your first payment is taken only when the trial ends.</p>
    </section>
    <section className="privacy-section">
      <h2>3. Cancelling your plan</h2>
      <ul className="privacy-list">
        <li>You can cancel anytime from <strong>Account → Billing</strong> in your Voxlae workspace, or by emailing <a href="mailto:support@voxlae.com">support@voxlae.com</a>.</li>
        <li>Cancelling stops all future renewals. You keep full access until the end of the period you’ve already paid for.</li>
        <li>If you cancel before your first payment (for example, during your trial), you are not charged at all.</li>
        <li>After your plan ends, your public Store stays online. Editing it, creating or switching on Instagram DM automations and using the tools need an active plan.</li>
      </ul>
    </section>
    <section className="privacy-section">
      <h2>4. Refunds</h2>
      <ul className="privacy-list">
        <li><strong>First payment:</strong> if you’re not happy with Voxlae, ask for a refund within 7 days of your first payment on a plan and we’ll refund it in full.</li>
        <li><strong>Charged in error:</strong> if you were charged twice, charged after you cancelled, or charged because of a mistake on our side, we will refund the incorrect amount in full.</li>
        <li><strong>Renewals:</strong> other renewal payments are not refundable, but you can cancel anytime to stop the next one.</li>
      </ul>
      <p>To request a refund, email <a href="mailto:support@voxlae.com">support@voxlae.com</a> from the email address on your Voxlae account, with the payment ID from your Razorpay receipt or from Account → Billing.</p>
    </section>
    <section className="privacy-section">
      <h2>5. How long refunds take</h2>
      <p>We reply to refund requests within 2 business days. Approved refunds are issued through Razorpay to the original payment method (UPI, card or bank account). Your bank usually shows the money within 5–7 business days after we issue the refund.</p>
    </section>
    <section className="privacy-section">
      <h2>6. Failed payments</h2>
      <p>If a renewal payment fails, Razorpay retries it automatically for a few days and you keep access meanwhile. If every retry fails, the plan stops and nothing more is charged.</p>
    </section>
    <section className="privacy-section">
      <h2>7. Contact</h2>
      <p>Questions about a payment, cancellation or refund: <a href="mailto:support@voxlae.com">support@voxlae.com</a>. See also our <Link href="/terms">Terms of Service</Link> and <Link href="/pricing">pricing</Link>.</p>
    </section>
  </LegalPage>;
}
