import type { Metadata } from 'next';
import Link from 'next/link';
import MainLayout from '@/components/layout/MainLayout';
import WorkspaceAction from '@/components/marketing/WorkspaceAction';
import '@/styles/pages/Marketing.css';
import '@/styles/pages/Pricing.css';

export const metadata: Metadata = {
  title: { absolute: 'About Voxlae — Turn your influence into your own business' },
  description: 'Voxlae is a creator business workspace: your own Store, Instagram DM automations and creator tools in one place. Built in India for creators everywhere.',
  alternates: { canonical: '/about' },
};

export default function Page() {
  return <MainLayout><article className="mk-page pr-page">
    <div className="mk-hero-wrap"><header className="mk-hero" style={{ gridTemplateColumns: '1fr' }}>
      <div className="mk-hero__copy">
        <span className="mk-eyebrow"><i />ABOUT VOXLAE</span>
        <h1>Turn your influence into<br />your own business.</h1>
        <p className="mk-lead">You’ve built an audience that trusts your taste and your advice. Voxlae gives you the workspace to turn that trust into something you own: a Store for everything you share and sell, and Instagram conversations that bring people to it.</p>
        <div className="mk-actions"><WorkspaceAction destination="/influencer/dashboard" signedInLabel="Open your workspace" /></div>
      </div>
    </header></div>
    <div className="mk-content">
      <section aria-labelledby="ab-what">
        <span className="mk-eyebrow">WHAT WE BUILD</span><h2 id="ab-what" className="ab-title">One workspace for your creator business.</h2>
        <div className="ab-values">
          <div><h3>Your Store</h3><p>A customizable page at voxlae.com/s/your-name for your links, recommendations, digital products and 1:1 sessions, with 24 themes and simple analytics.</p></div>
          <div><h3>Instagram DM</h3><p>Reply to comments and send the right link by direct message automatically, using Instagram’s official API.</p></div>
          <div><h3>Creator tools</h3><p>Practical helpers like a caption keyword builder and an engagement-rate calculator, inside the same workspace.</p></div>
        </div>
      </section>
      <section className="ab-copy" aria-labelledby="ab-who">
        <h2 id="ab-who">Who we are</h2>
        <p>Voxlae is an independent business, operated by Kasala Fahadh as a sole proprietorship based in India and registered under the Government of India’s Udyam (MSME) scheme. We build for creators in India and around the world.</p>
        <p>We keep Voxlae honest and simple: one plan with a free trial, no hidden fees, and features that exist today rather than promises. In-Store checkout and bookings are next on our list, and we’ll say so clearly when they launch.</p>
        <p>Want to know more? See <Link href="/pricing">pricing</Link> or <Link href="/contact">contact us</Link>. We read every email.</p>
      </section>
    </div>
  </article></MainLayout>;
}
