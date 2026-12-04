"use client";

/**
 * TermsOfServicePage — Terms of Service for Voxlae
 *
 * Public page accessible at /terms (no authentication required).
 * Reuses the Privacy Policy stylesheet for a consistent legal-page layout.
 */

import React from 'react';
import { Link } from '@/lib/router';
import Seo from '../components/common/Seo';
import '../styles/pages/PrivacyPolicy.css';

const TermsOfServicePage: React.FC = () => {
  return (
    <div className="privacy-page">
      <Seo
        title="Terms of Service — Voxlae"
        description="The terms that govern your use of Voxlae, including your Store, Instagram automations, plans and payments, acceptable use, and governing law."
        canonicalPath="/terms"
        type="article"
      />
      <div className="privacy-container">
        <header className="privacy-header">
          <Link to="/" className="privacy-back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Home
          </Link>
          <h1 className="privacy-title">Terms of Service</h1>
          <p className="privacy-updated">Last updated: December 5, 2026</p>
        </header>

        <div className="privacy-content">
          {/* Agreement */}
          <section className="privacy-section">
            <h2>1. Agreement to These Terms</h2>
            <p>
              These Terms of Service ("Terms") form a legally binding agreement between you and
              Voxlae ("Voxlae", "we", "us", or "our") governing your access to and use of our
              website at voxlae.com and our related products and services (collectively, the
              "Service").
            </p>
            <p>
              By creating an account or otherwise using the Service, you agree to these Terms and to
              our <Link to="/privacy">Privacy Policy</Link>, which is incorporated by reference. If
              you do not agree, do not use the Service.
            </p>
          </section>

          {/* Who we are */}
          <section className="privacy-section">
            <h2>2. Who We Are</h2>
            <p>
              Voxlae is operated by Kasala Fahadh as a sole proprietorship based in India and
              registered under the Government of India's Udyam (MSME) registration. References to
              "Voxlae", "we" and "us" in these Terms mean that business. Voxlae is a creator business
              workspace that helps influencers and content creators turn their influence into their own
              business, with a customizable Store, Instagram comment-to-DM automations and creator
              tools.
            </p>
          </section>

          {/* Eligibility */}
          <section className="privacy-section">
            <h2>3. Eligibility</h2>
            <p>
              To use the Service you must be at least 18 years old (or the age of majority in your
              jurisdiction) and capable of entering into a binding contract. You must also meet the
              minimum age and eligibility requirements of any third-party platform you connect. By
              using the Service, you represent that you meet these requirements and that the
              information you provide is accurate.
            </p>
          </section>

          {/* Description of the Service */}
          <section className="privacy-section">
            <h2>4. The Service</h2>
            <p>
              The Service lets you build and publish a public Store at voxlae.com/s/your-name (with
              links, product recommendations, digital products, 1:1 sessions, photos and analytics),
              connect supported social accounts such as Instagram, configure automations such as
              Instagram comment-triggered replies and direct messages, and use creator tools. We may
              add, modify, or discontinue features at any time.
            </p>
          </section>

          {/* Accounts */}
          <section className="privacy-section">
            <h2>5. Your Account</h2>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials and
              for all activity that occurs under your account. You agree to provide accurate
              information, keep it up to date, and notify us promptly of any unauthorized use. We may
              suspend or terminate accounts that violate these Terms.
            </p>
          </section>

          {/* Connecting third-party accounts */}
          <section className="privacy-section">
            <h2>6. Connecting Third-Party Accounts</h2>
            <p>
              When you connect a third-party account (such as Instagram, YouTube, or
              Google), you authorize Voxlae to access and process data from that platform through its
              official APIs, as described in our <Link to="/privacy">Privacy Policy</Link>. You
              represent that you own or are authorized to connect those accounts.
            </p>
            <p>
              Your use of each connected platform remains subject to that platform's own terms and
              policies, and you agree to comply with them. Voxlae is an independent service and is not
              endorsed by, certified by, or affiliated with Meta Platforms, Inc., Instagram,
              Google, or YouTube. You may disconnect any platform at any time.
            </p>
          </section>

          {/* Instagram Automations */}
          <section className="privacy-section">
            <h2>7. Instagram Automations &amp; Messaging</h2>
            <p>
              If you use Instagram Automations, you are solely responsible for the automations you
              configure and the messages sent from your connected account, including all reply and
              direct-message content and links. You agree to:
            </p>
            <ul className="privacy-list">
              <li>
                use automations only on accounts and content you own or are authorized to manage;
              </li>
              <li>
                comply with Meta's Platform Terms, Community Guidelines, and messaging and automation
                policies;
              </li>
              <li>
                honor opt-out requests (for example, recipients replying "STOP");
              </li>
              <li>
                not use the Service to send spam, deceptive, unlawful, harmful, or infringing
                content, or to harass any person.
              </li>
            </ul>
            <p>
              We may throttle, suspend, or disable automations that appear to violate these Terms or
              any platform policy, in order to protect you, other users, and the connected platforms.
            </p>
          </section>

          {/* Store and sales */}
          <section className="privacy-section">
            <h2>8. Your Store &amp; What You Sell</h2>
            <p>
              Your Store is public once you publish it. You are responsible for everything on it,
              including your photos, text, prices, links and the products, sessions or
              recommendations you offer. In particular:
            </p>
            <ul className="privacy-list">
              <li>
                Buyers currently pay you directly on your own checkout or booking page. Voxlae is not
                a party to those sales, does not collect or hold that money, and is not responsible
                for delivering, refunding or supporting what you sell. You are responsible for your
                own terms, refunds, taxes and invoices for your sales.
              </li>
              <li>
                Your offers must be lawful and accurately described, and you must have the rights to
                sell or recommend them. Clearly disclose affiliate or sponsored links where the law
                or platform rules require it.
              </li>
              <li>
                You may not use your Store for illegal, counterfeit, adult, gambling, weapons, drugs,
                financial-scheme or other prohibited products or services, or to mislead visitors.
              </li>
            </ul>
            <p>
              We may hide or unpublish a Store, or remove content from it, if it appears to break
              these Terms or the law. Your Store address can be changed once every 14 days; a
              previous address redirects to the new one for 30 days and is then released.
            </p>
          </section>

          {/* Acceptable use */}
          <section className="privacy-section">
            <h2>9. Acceptable Use</h2>
            <p>When using the Service, you agree not to:</p>
            <ul className="privacy-list">
              <li>violate any applicable law or the rights of others;</li>
              <li>
                access, interfere with, or disrupt the Service, its security, or its underlying
                systems, or attempt to circumvent any rate limits or access controls;
              </li>
              <li>
                reverse engineer, scrape, or copy the Service except as permitted by law;
              </li>
              <li>
                upload malicious code, or use the Service to distribute spam or unauthorized
                advertising;
              </li>
              <li>
                misrepresent your identity or your authority to connect an account, or use the
                Service to infringe intellectual property or privacy rights.
              </li>
            </ul>
          </section>

          {/* User content */}
          <section className="privacy-section">
            <h2>10. Your Content</h2>
            <p>
              You retain ownership of the content and information you provide or connect to the
              Service ("Your Content"). You grant Voxlae a limited, non-exclusive license to host,
              process, and display Your Content solely to operate and provide the Service to you and
              to deliver the features you enable. You are responsible for Your Content and for having
              the rights necessary to use it with the Service.
            </p>
          </section>

          {/* IP */}
          <section className="privacy-section">
            <h2>11. Intellectual Property</h2>
            <p>
              The Service, including its software, design, and the Voxlae name and logo, is owned by
              Voxlae and protected by intellectual-property laws. Except for the rights expressly
              granted to you in these Terms, we reserve all rights in the Service. You may not use our
              branding without our prior written permission.
            </p>
          </section>

          {/* Fees */}
          <section className="privacy-section">
            <h2>12. Plans, Fees &amp; Payments</h2>
            <p>
              The Service is offered as a paid subscription, the Voxlae Creator plan, currently
              ₹199 per month or ₹1,990 per year including applicable taxes (see{' '}
              <Link to="/pricing">Pricing</Link>).
            </p>
            <ul className="privacy-list">
              <li>
                <strong>Free trial:</strong> new accounts get a 14-day free trial with no payment
                method required. After the trial, editing your Store, creating or switching on
                Instagram automations and using the tools require an active plan. Your published
                Store stays online.
              </li>
              <li>
                <strong>Automatic renewal:</strong> plans renew automatically at the end of each
                billing period using the payment method or UPI AutoPay mandate you authorize, until
                you cancel. If you subscribe during your trial, the first payment is taken when the
                trial ends.
              </li>
              <li>
                <strong>Cancellation:</strong> you can cancel anytime from Account → Billing. You keep
                access until the end of the period already paid for, and you will not be charged
                again.
              </li>
              <li>
                <strong>Refunds:</strong> refunds are handled as described in our{' '}
                <Link to="/refund-policy">Refund &amp; Cancellation Policy</Link>.
              </li>
              <li>
                <strong>Payment processing:</strong> payments are processed by Razorpay. We do not
                store your card, UPI or bank details.
              </li>
              <li>
                <strong>Price changes:</strong> we may change prices for future billing periods. We
                will tell you by email at least 14 days before a change affects your renewal, and you
                can cancel before it applies.
              </li>
              <li>
                <strong>Fees on sales:</strong> Voxlae does not currently charge any fee on sales you
                make through your own checkout links. If we introduce in-Store checkout, its fees
                will be shown before you use it.
              </li>
            </ul>
          </section>

          {/* Third-party services */}
          <section className="privacy-section">
            <h2>13. Third-Party Services</h2>
            <p>
              The Service relies on and interoperates with third-party platforms and services. We do
              not control those platforms and are not responsible for their availability, content, or
              policies, or for changes they make to their APIs that affect the Service. Your use of
              third-party services is governed by their respective terms.
            </p>
          </section>

          {/* Disclaimers */}
          <section className="privacy-section">
            <h2>14. Disclaimers</h2>
            <p>
              The Service is provided on an "as is" and "as available" basis, without warranties of
              any kind, whether express or implied, including warranties of merchantability, fitness
              for a particular purpose, and non-infringement. We do not warrant that the Service will
              be uninterrupted, error-free, or secure. Voxlae provides analytics and growth tools;
              we do not guarantee any particular results, follower growth, reach, revenue, or other
              outcome from your use of the Service.
            </p>
          </section>

          {/* Limitation of liability */}
          <section className="privacy-section">
            <h2>15. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, Voxlae and its operator will not be liable for
              any indirect, incidental, special, consequential, or punitive damages, or for any loss
              of profits, data, goodwill, or business, arising out of or related to your use of the
              Service. To the extent liability cannot be excluded, our total aggregate liability for
              any claim relating to the Service will not exceed the greater of the amount you paid us
              for the Service in the three months before the claim, or INR 5,000.
            </p>
          </section>

          {/* Indemnification */}
          <section className="privacy-section">
            <h2>16. Indemnification</h2>
            <p>
              You agree to indemnify and hold harmless Voxlae and its operator from any claims,
              damages, liabilities, and expenses (including reasonable legal fees) arising from your
              use of the Service, Your Content, your automations and messages, or your violation of
              these Terms or any applicable law or third-party platform policy.
            </p>
          </section>

          {/* Termination */}
          <section className="privacy-section">
            <h2>17. Suspension &amp; Termination</h2>
            <p>
              You may stop using the Service and delete your account at any time. We may suspend or
              terminate your access if you violate these Terms, if required to protect the Service or
              other users, or if required by law or by a connected platform. Upon termination, the
              rights granted to you under these Terms end, while the provisions that by their nature
              should survive (such as those on intellectual property, disclaimers, liability, and
              governing law) will continue to apply.
            </p>
          </section>

          {/* Changes */}
          <section className="privacy-section">
            <h2>18. Changes to the Service &amp; Terms</h2>
            <p>
              We may modify the Service and these Terms from time to time. When we make material
              changes to these Terms, we will update the "Last updated" date above and, where
              appropriate, provide additional notice. Your continued use of the Service after an
              update means you accept the revised Terms.
            </p>
          </section>

          {/* Governing law */}
          <section className="privacy-section">
            <h2>19. Governing Law &amp; Disputes</h2>
            <p>
              These Terms are governed by the laws of India, without regard to conflict-of-laws
              rules. You agree that the courts located in India will have exclusive jurisdiction over
              any dispute arising out of or relating to these Terms or the Service, subject to any
              non-waivable rights you may have under applicable law.
            </p>
          </section>

          {/* Contact */}
          <section className="privacy-section">
            <h2>20. Contact Us</h2>
            <p>
              If you have questions about these Terms, please contact us at:
            </p>
            <p className="privacy-contact">
              <a href="mailto:info@voxlae.com">info@voxlae.com</a>
            </p>
            <p>
              For help with your account, billing or refunds, email{' '}
              <a href="mailto:support@voxlae.com">support@voxlae.com</a> or see our{' '}
              <Link to="/contact">contact page</Link>.
            </p>
          </section>
        </div>

        <footer className="privacy-footer">
          <p>© {new Date().getFullYear()} Voxlae. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
