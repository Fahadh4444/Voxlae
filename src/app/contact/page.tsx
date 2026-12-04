import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: { absolute: 'Contact Us — Voxlae' },
  description: 'How to reach Voxlae for help with your account, billing and refunds, partnerships or legal questions.',
  alternates: { canonical: '/contact' },
};

const CHANNELS = [
  { email: 'support@voxlae.com', title: 'Help with your account', text: 'Signing in, your Store, Instagram DM, billing, cancellations, refunds and data deletion requests.' },
  { email: 'contact@voxlae.com', title: 'Business and partnerships', text: 'Partnerships, press, collaborations and general questions about Voxlae.' },
  { email: 'info@voxlae.com', title: 'Legal notices', text: 'Questions about our Terms of Service or Privacy Policy, and formal notices.' },
];

export default function Page() {
  return <LegalPage title="Contact Us" updated="December 5, 2026">
    <section className="privacy-section">
      <h2>Talk to us</h2>
      <p>Voxlae is a creator business workspace operated by Kasala Fahadh as a sole proprietorship based in India (Udyam/MSME registered). The quickest way to reach us is email. We reply within 2 business days, Monday to Friday.</p>
      <ul className="privacy-list">
        {CHANNELS.map(channel => <li key={channel.email}><strong>{channel.title}:</strong> <a href={`mailto:${channel.email}`}>{channel.email}</a>. {channel.text}</li>)}
      </ul>
      <p>When writing about your account or a payment, please email us from the address you use for Voxlae and include any payment ID, so we can find it quickly.</p>
    </section>
    <section className="privacy-section">
      <h2>Helpful pages</h2>
      <p><Link href="/pricing">Pricing</Link> · <Link href="/refund-policy">Refund &amp; cancellation policy</Link> · <Link href="/shipping-policy">Shipping &amp; delivery</Link> · <Link href="/terms">Terms of Service</Link> · <Link href="/privacy">Privacy Policy</Link></p>
    </section>
  </LegalPage>;
}
