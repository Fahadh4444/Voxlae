import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: { absolute: 'Shipping & Delivery Policy — Voxlae' },
  description: 'Voxlae is an online service. How and when your plan is delivered after payment.',
  alternates: { canonical: '/shipping-policy' },
};

export default function Page() {
  return <LegalPage title="Shipping & Delivery Policy" updated="December 5, 2026">
    <section className="privacy-section">
      <h2>1. No physical shipping</h2>
      <p>Voxlae is an online software service. We don’t sell or ship physical goods, so there are no shipping charges and no delivery address is needed.</p>
    </section>
    <section className="privacy-section">
      <h2>2. How your plan is delivered</h2>
      <ul className="privacy-list">
        <li>Your Voxlae Creator plan is delivered online, in your Voxlae workspace at voxlae.com, as soon as Razorpay confirms your payment. This usually takes less than a minute.</li>
        <li>Razorpay emails a payment receipt to the email address you use at checkout.</li>
        <li>If you subscribe during your free trial, your plan is set up straight away and your first payment is taken when the trial ends.</li>
      </ul>
      <p>If your plan doesn’t show as active in <strong>Account → Billing</strong> within 24 hours of a successful payment, email <a href="mailto:support@voxlae.com">support@voxlae.com</a> with your payment ID and we’ll fix it.</p>
    </section>
    <section className="privacy-section">
      <h2>3. Products sold on creator Stores</h2>
      <p>Digital products and 1:1 sessions shown on a creator’s Voxlae Store are sold and delivered by that creator, through their own checkout or booking page. Delivery questions about those purchases should go to the creator.</p>
    </section>
    <section className="privacy-section">
      <h2>4. Contact</h2>
      <p>Email <a href="mailto:support@voxlae.com">support@voxlae.com</a>. Read our <Link href="/refund-policy">refund and cancellation policy</Link>.</p>
    </section>
  </LegalPage>;
}
