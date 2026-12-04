"use client";

import Link from 'next/link';
import VoxlaeLogo from '../common/VoxlaeLogo';
import { FEATURES } from '@/config/features';
import '../../styles/components/Footer.css';

export default function Footer() {
  return (
    <footer className="vx-footer">
      <div className="vx-footer__inner">
        <div className="vx-footer__top">
          <div className="vx-footer__identity"><Link href="/" aria-label="Voxlae home"><VoxlaeLogo size={34} darkMode /></Link><p>Your influence. Your possibilities.<br />Instagram DM and your creator Store.</p><span className="vx-footer__launch-note"><i /> Creator workspace · Early access</span></div>
          <div className="vx-footer__col"><h2>Explore Voxlae</h2><Link href="/#creator-page">Store</Link><Link href="/#instagram-dm">Instagram DM</Link><Link href="/tools">More tools</Link><Link href="/compare">Compare</Link><Link href="/guides/instagram-comment-to-dm">Setup guide</Link><Link href="/tools/comment-keyword-generator">Caption builder</Link><Link href="/tools/engagement-rate-calculator">Engagement calculator</Link></div>
          <div className="vx-footer__col"><h2>Get involved</h2><Link href="/signup">{FEATURES.waitlist ? 'Join the creator waitlist' : 'Get early access'}</Link><Link href="/signin">Log in to Voxlae</Link><Link href="/manychat-alternative">Manychat alternative</Link><Link href="/linktree-alternative">Linktree alternative</Link><Link href="/compare/voxlae-vs-linkdm">Voxlae vs LinkDM</Link></div>
          <div className="vx-footer__col"><h2>Company</h2><Link href="/about">About</Link><Link href="/pricing">Pricing</Link><Link href="/contact">Contact</Link><Link href="/refund-policy">Refunds &amp; cancellation</Link><Link href="/shipping-policy">Shipping &amp; delivery</Link><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of service</Link></div>
        </div>
        <div className="vx-footer__wordmark" aria-hidden="true">VOXLAE</div>
        <div className="vx-footer__bottom"><p>© {new Date().getFullYear()} Voxlae. All rights reserved.</p><p>Made with creators in mind.</p><a href="#">Back to top ↑</a></div>
      </div>
    </footer>
  );
}
