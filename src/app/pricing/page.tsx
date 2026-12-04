import type { Metadata } from 'next';
import Link from 'next/link';
import MainLayout from '@/components/layout/MainLayout';
import CreatorIcon from '@/components/marketing/CreatorIcon';
import WorkspaceAction from '@/components/marketing/WorkspaceAction';
import { BILLING_PLANS, formatRupees, yearlyPerMonth, PLAN_FEATURES, PLANNED_SALES_COMMISSION_PERCENT, TRIAL_DAYS } from '@/domains/billing/plans';
import { SITE_URL } from '@/lib/env';
import '@/styles/pages/Marketing.css';
import '@/styles/pages/Pricing.css';

const monthly = BILLING_PLANS.monthly, yearly = BILLING_PLANS.yearly;
const description = `One Voxlae Creator plan: ${formatRupees(monthly.amount)}/month or ${formatRupees(yearly.amount)}/year with your Store, Instagram DM automations and tools. ${TRIAL_DAYS}-day free trial.`;
export const metadata: Metadata = {
  title: { absolute: 'Pricing — Voxlae Creator plan' },
  description,
  alternates: { canonical: '/pricing' },
  openGraph: { type: 'website', title: 'Voxlae pricing', description, url: '/pricing' },
};

const FAQS = [
  { question: 'What happens after the free trial?', answer: `Your trial lasts ${TRIAL_DAYS} days and needs no payment method. If you don’t choose a plan, your public Store stays online, but editing it, creating or switching on Instagram DM automations and using the tools need a plan. Automations you already set up keep running.` },
  { question: 'Can I cancel anytime?', answer: 'Yes. Cancel from Account → Billing. You won’t be charged again, and you keep access until the end of the period you’ve paid for.' },
  { question: 'How do I pay?', answer: 'Payments are processed securely by Razorpay. You can pay with UPI (including UPI AutoPay), debit and credit cards or netbanking. Prices are in Indian rupees and include applicable taxes.' },
  { question: 'Do you take a cut of my sales?', answer: `Not today. Buyers pay you directly through your own checkout or booking link, and Voxlae takes nothing from those sales. When in-Store checkout launches, a ${PLANNED_SALES_COMMISSION_PERCENT}% Voxlae fee per sale will apply to sales made through it, plus payment processing charges. We’ll announce it before it starts.` },
  { question: 'Can I get a refund?', answer: 'If Voxlae isn’t right for you, ask within 7 days of your first payment for a full refund. Duplicate or mistaken charges are always refunded. See the refund policy for details.' },
];

export default function Page() {
  const jsonLd = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Voxlae', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: `${SITE_URL}/pricing`,
    offers: [{ '@type': 'Offer', name: 'Voxlae Creator · Monthly', price: monthly.amount / 100, priceCurrency: 'INR' }, { '@type': 'Offer', name: 'Voxlae Creator · Yearly', price: yearly.amount / 100, priceCurrency: 'INR' }] };
  return <MainLayout><article className="mk-page pr-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <div className="mk-hero-wrap"><header className="mk-hero">
      <div className="mk-hero__copy">
        <span className="mk-eyebrow"><i />PRICING</span>
        <h1>One plan.<br />Everything you need.</h1>
        <p className="mk-lead">Your Store, Instagram DM automations and creator tools in one workspace, at a price made for creators who are just getting started.</p>
        <div className="mk-actions"><WorkspaceAction destination="/account?tab=billing" signedInLabel="Choose your plan" /></div>
        <p className="mk-availability">{TRIAL_DAYS}-day free trial · No payment method needed to start</p>
      </div>
      <div className="pr-card" aria-label="Voxlae Creator plan">
        <span className="pr-card__name">Voxlae Creator</span>
        <div className="pr-card__prices">
          <div><strong>{formatRupees(monthly.amount)}</strong><span>/month</span><small>Billed monthly</small></div>
          <div className="pr-card__best"><em>2 months free</em><strong>{formatRupees(yearly.amount)}</strong><span>/year</span><small>About {formatRupees(yearlyPerMonth())}/month, billed yearly</small></div>
        </div>
        <ul>{PLAN_FEATURES.map(feature => <li key={feature}><CreatorIcon name="check" />{feature}</li>)}</ul>
        <p>Prices include applicable taxes. Cancel anytime.</p>
      </div>
    </header></div>
    <div className="mk-content">
      <section className="pr-sales" aria-labelledby="pr-sales-title">
        <div><span className="mk-eyebrow">YOUR SALES</span><h2 id="pr-sales-title">What you earn stays yours.</h2></div>
        <div className="pr-sales__grid">
          <div><strong>0%</strong><h3>Today</h3><p>Buyers pay you on your own checkout or booking link. Voxlae doesn’t take a cut.</p></div>
          <div><strong>{PLANNED_SALES_COMMISSION_PERCENT}%</strong><h3>With in-Store checkout (coming)</h3><p>When buyers can pay inside your Store, a {PLANNED_SALES_COMMISSION_PERCENT}% Voxlae fee applies to those sales, plus payment processing charges.</p></div>
        </div>
      </section>
      <section className="mk-faq-section"><div><span className="mk-eyebrow">GOOD TO KNOW</span><h2>Questions about<br />pricing.</h2><p>Still unsure? Email <a href="mailto:support@voxlae.com">support@voxlae.com</a>.</p></div>
        <div className="mk-faq">{FAQS.map(faq => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</div>
      </section>
      <p className="pr-links"><Link href="/refund-policy">Refund &amp; cancellation policy</Link> · <Link href="/shipping-policy">Delivery policy</Link> · <Link href="/terms">Terms of Service</Link> · <Link href="/contact">Contact</Link></p>
    </div>
  </article></MainLayout>;
}
