import Link from 'next/link';
import type { ReactNode } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import '@/styles/pages/PrivacyPolicy.css';

/** Shared layout for policy pages (refunds, delivery, contact), matching Terms and Privacy. */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return <MainLayout><div className="privacy-page"><div className="privacy-container">
    <header className="privacy-header">
      <Link href="/" className="privacy-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>Back to Home</Link>
      <h1 className="privacy-title">{title}</h1>
      <p className="privacy-updated">Last updated: {updated}</p>
    </header>
    <div className="privacy-content">{children}</div>
    <footer className="privacy-footer"><p>© {new Date().getFullYear()} Voxlae. All rights reserved.</p></footer>
  </div></div></MainLayout>;
}
