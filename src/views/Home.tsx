"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FEATURES } from '@/config/features';
import { useUser } from '@/context/UserContext';
import { LANDING_FAQS } from '@/content/landing';
import CreatorToolsCards from '@/components/marketing/CreatorToolsCards';
import '../styles/pages/Home.css';

type IconName = 'link' | 'shop' | 'calendar' | 'download' | 'message' | 'chart' | 'arrow' | 'check' | 'globe' | 'play' | 'instagram' | 'spark' | 'heart';

function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    link: <><path d="M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2" /><path d="M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2" /></>,
    shop: <><path d="M5 7h14l2 14H3L5 7Z" /><path d="M8 8V6a4 4 0 0 1 8 0v2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18m-13 5h2m4 0h2" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></>,
    message: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5Z" /><path d="M7 10h10M7 14h6" /></>,
    chart: <><path d="M3 3v18h18M7 15l4-5 4 3 6-8" /></>,
    arrow: <><path d="M4 12h16m-6-6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18M5 6.5h14M5 17.5h14" /></>,
    play: <><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3V9Z" /></>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>,
    spark: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" /></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const OFFERINGS = [
  { id: 'shop', label: 'Product picks', icon: 'shop', title: '“Where did you get that?”', description: 'Give your recommendations a home. Your creator Store brings product picks and existing affiliate links together in shareable collections. Cards open the external destination.', points: ['Curated collections for every post', 'Your existing affiliate links', 'A direct path from content to product'], accent: 'peach' },
  { id: 'bookings', label: '1:1 sessions', icon: 'calendar', title: 'Make room for meaningful conversations.', description: 'Turn what you know into a bookable session. We’re designing a simple way to share your time, set your availability and manage bookings.', points: ['Coaching, consultations and advice', 'Your time, duration and price', 'A clear booking journey for your audience'], accent: 'lavender' },
  { id: 'digital', label: 'Digital products', icon: 'download', title: 'Create it once. Share it with your people.', description: 'Give your guides, templates and resources a place on your page. Digital product sales and delivery are part of the Voxlae roadmap.', points: ['Guides, templates and downloadable resources', 'A dedicated page for each offer', 'A clear path from purchase to access'], accent: 'mint' },
] as const;

function CreatorPreview({ active }: { active: number }) {
  return (
    <div className={`creator-preview creator-preview--${OFFERINGS[active].accent}`}>
      <div className="preview-browser"><span /><span /><span /><span className="preview-browser__address"><Icon name="link" /> Your Voxlae creator page</span></div>
      <div className="preview-canvas">
        <div className="preview-orbit preview-orbit--one" /><div className="preview-orbit preview-orbit--two" />
        <div className="creator-phone">
          <div className="creator-phone__notch" />
          <div className="creator-phone__profile"><div className="creator-avatar">a<span><Icon name="spark" /></span></div><strong>ananya creates</strong><p>A little style. A lot of everyday joy.</p><div className="creator-socials"><Icon name="instagram" /><Icon name="play" /><Icon name="globe" /></div></div>
          <div className="preview-offer" key={active}>
            {active === 0 && <><div className="preview-collection"><span className="preview-product preview-product--bag"><Icon name="shop" /></span><span className="preview-product preview-product--bottle"><Icon name="heart" /></span></div><div className="preview-offer__title"><span>My everyday favourites</span><Icon name="arrow" /></div><p>The things you keep asking about.</p><div className="preview-offer__button">Explore my picks <Icon name="arrow" /></div></>}
            {active === 1 && <><div className="preview-session"><Icon name="calendar" /><span>LET’S MAKE TIME</span></div><div className="preview-offer__title"><span>Your next creative step</span></div><p>A 30-minute conversation, just for you.</p><div className="preview-slots"><span>10:00 AM</span><span>11:30 AM</span><span>2:00 PM</span></div><div className="preview-offer__button">Find a time <Icon name="arrow" /></div></>}
            {active === 2 && <><div className="preview-download"><Icon name="download" /><span>THE EVERYDAY<br />CREATOR KIT</span><small>GUIDES / CHECKLISTS / TEMPLATES</small></div><div className="preview-offer__title"><span>A little help getting started</span></div><p>My favourite tools, in one resource.</p><div className="preview-offer__button">Explore the kit <Icon name="arrow" /></div></>}
          </div>
          <span className="creator-phone__credit">made for creators · voxlae</span>
        </div>
        <div className="preview-note"><Icon name={OFFERINGS[active].icon} /><span>{active === 0 ? 'Your taste. Your storefront.' : active === 1 ? 'Your knowledge has value.' : 'Your ideas, ready to share.'}</span></div>
      </div>
      <div className="preview-caption"><span className="status-dot" /> {active === 0 ? 'Store example · Sample creator and content' : 'Future concept · Bookings and checkout are planned'}</div>
    </div>
  );
}

export default function Home() {
  const { isAuthenticated } = useUser();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeOffer, setActiveOffer] = useState(0);
  const offer = OFFERINGS[activeOffer];
  const signupHref = isAuthenticated ? '/influencer/dashboard' : '/signup';
  const ctaLabel = isAuthenticated ? 'Open your workspace' : FEATURES.waitlist ? 'Join the creator waitlist' : 'Get started with Voxlae';

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    root.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="vxl" ref={rootRef}>
      <a className="vxl-skip" href="#creator-page">Skip to product details</a>
      <div className="creator-first-screen">
      <header className="creator-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-halo hero-halo--warm" aria-hidden="true" /><div className="hero-halo hero-halo--cool" aria-hidden="true" />
        <div className="hero-decorations" aria-hidden="true">
          <div className="float-icon float-icon--ig"><Icon name="instagram" /></div><div className="float-icon float-icon--video"><Icon name="play" /></div><div className="float-icon float-icon--link"><Icon name="link" /></div>
          <div className="hero-float hero-float--booking"><span className="float-symbol mint"><Icon name="message" /></span><div><b>Send the link they asked for</b><span>Replies with links you choose</span></div></div>
          <div className="hero-float hero-float--shop"><span className="float-symbol peach"><Icon name="shop" /></span><div><b>Your picks. One place.</b><span>A storefront that feels like you</span></div></div>
          <div className="hero-mini-page"><div className="mini-page__bar"><i /><i /><i /></div><div className="mini-page__avatar">a</div><span /><div className="mini-page__tile"><Icon name="shop" /><i /></div><div className="mini-page__tile"><Icon name="calendar" /><i /></div><div className="mini-page__tile"><Icon name="download" /><i /></div></div>
          <div className="hero-tag hero-tag--one">#yourOwnThing</div><div className="hero-tag hero-tag--two"><Icon name="heart" /> made for creators</div>
        </div>
        <div className="creator-hero__inner">
          <div className="hero-eyebrow"><span className="status-dot" /> YOUR CREATOR BUSINESS WORKSPACE</div>
          <h1>Turn your influence<br />into <span>your own business.</span></h1>
          <p>Your Instagram conversations. Your links and recommendations.<br className="desktop-break" /> Bring them together in your own creator workspace.</p>
          <div className="hero-actions"><Link href={signupHref} className="creator-button creator-button--primary">{ctaLabel}<Icon name="arrow" /></Link><a href="#creator-page" className="creator-button creator-button--outline">Explore your creator Store <span>↘</span></a></div>
<p className="hero-footnote">For influencers and content creators everywhere.<br /><span>Store publishing is built. Native payments and bookings are planned.</span></p>
        </div>
        <a className="hero-scroll" href="#creator-page"><span>YOUR NEXT CHAPTER STARTS HERE</span><span>↓</span></a>
      </header>

      <div className="creator-strip" aria-label="Your creator workspace"><div className="landing-wrap"><span><Icon name="link" /> One link in bio</span><span><Icon name="shop" /> Your product picks</span><span><Icon name="heart" /> Your community, closer</span><span><Icon name="globe" /> Made for creators everywhere</span></div></div>
      </div>



      <section className="creator-section creator-showcase" id="creator-page">
        <div className="landing-wrap">
          <div className="section-intro" data-reveal><span className="section-kicker">ONE LINK. ALL OF YOU.</span><h2>Your audience follows you.<br /><span>Give them somewhere to go.</span></h2><p>Publish a Store for your links and product recommendations. Keep a private draft while you edit, then share the version you choose.</p></div>
          <div className="showcase-grid" data-reveal>
            <div className="showcase-story"><div className="preview-label">{activeOffer === 0 ? 'YOUR CREATOR STORE' : 'THE COMMERCE ROADMAP'} <span>{activeOffer === 0 ? 'Built for sharing' : 'Planned'}</span></div><div className="offering-tabs" role="group" aria-label="Explore creator page previews">{OFFERINGS.map((item, index) => <button key={item.id} type="button" aria-pressed={index === activeOffer} aria-controls="offering-preview" onClick={() => setActiveOffer(index)}><Icon name={item.icon} />{item.label}</button>)}</div><div className="offering-copy" id="offering-preview"><span className="offering-number">0{activeOffer + 1} / YOUR NEXT WAY TO EARN</span><h3>{offer.title}</h3><p>{offer.description}</p><ul>{offer.points.map((point) => <li key={point}><Icon name="check" />{point}</li>)}</ul></div><Link className="text-link" href={signupHref}>Start your creator workspace <Icon name="arrow" /></Link></div>
            <CreatorPreview active={activeOffer} />
          </div>
        </div>
      </section>

      <section className="creator-section creator-tools" id="tools">
        <div className="landing-wrap">
          <div className="section-intro section-intro--split" data-reveal><div><span className="section-kicker">LESS ADMIN. MORE CREATING.</span><h2>Keep the creative part.<br /><span>Simplify the rest.</span></h2></div><p>From the first “send me the link” to your published Store, organize your everyday creator workflow in one place.</p></div>
          <div className="tools-grid">
            <article className="tool-card tool-card--dm" id="instagram-dm" data-reveal><div className="tool-card__top"><span className="tool-icon"><Icon name="message" /></span><span className="tool-status">{FEATURES.automations ? 'Available in early access' : 'In development'}</span></div><h3>Send the link.<br />Keep the conversation.</h3><p>Instagram comment-to-DM automation helps deliver the link your audience asks for, using triggers and replies you choose.</p><div className="dm-demo" aria-label="Example automated conversation"><div className="dm-comment"><span className="dm-avatar">m</span><div><b>maya</b><span>Love this! Can you share the link?</span></div><Icon name="heart" /></div><div className="dm-connector"><span /><Icon name="message" /><span /></div><div className="dm-reply"><Icon name="instagram" /><div><span>Your reply</span><p>Of course! Here are my favourites.</p><div>Explore the collection <Icon name="arrow" /></div></div></div><span className="demo-label">Illustrative workflow</span></div></article>
            <article className="tool-card tool-card--analytics" data-reveal><div className="tool-card__top"><span className="tool-icon"><Icon name="chart" /></span><span className="tool-status">Available in early access</span></div><h3>Understand what<br />your audience loves.</h3><p>See Store visits, item clicks, source hostnames and device categories over 7, 30 or 90 days. These are browser-session counts, not verified sales.</p><div className="analytics-demo" aria-label="Illustrative Store analytics"><div className="analytics-demo__head"><span>Store visits and clicks</span><span>Sample view</span></div><div className="analytics-bars">{[36, 54, 42, 72, 57, 86, 68, 96, 77, 100, 85, 116].map((height, index) => <i key={index} style={{ '--bar-height': `${height}px`, '--bar-delay': `${index * 45}ms` } as React.CSSProperties} />)}</div><div className="analytics-demo__legend"><span><i /> Visits</span><span><i /> Item clicks</span></div></div></article>
            <article className="tool-card tool-card--small" data-reveal><span className="tool-icon"><Icon name="link" /></span><div><h3>One home for your links.</h3><p>A public Store for links, collections and external product picks. Customize 24 themes and three layouts.</p><a className="text-link" href="#creator-page">Explore the Store <Icon name="arrow" /></a></div></article>
            <article className="tool-card tool-card--small" data-reveal><span className="tool-icon"><Icon name="calendar" /></span><div><h3>Your time, on your terms.</h3><p>A booking flow designed around your availability, with fewer messages back and forth.</p><span className="planned-label">Planned</span></div></article>
          </div>
        </div>
      </section>

      <section className="creator-section creator-journey" id="how-it-works"><div className="landing-wrap"><div className="section-intro" data-reveal><span className="section-kicker">A SIMPLER CREATOR JOURNEY</span><h2>From “link, please”<br /><span>to your next opportunity.</span></h2><p>Start with your Store, then connect a supported Instagram DM workflow when available to your account.</p></div><div className="journey-grid">{[{ icon: 'heart', title: 'Make it yours', text: 'Bring your identity, your niche and the things your audience comes to you for.' }, { icon: 'shop', title: 'Add your first links', text: 'Organize product recommendations and resources. Save privately, preview and publish when ready.' }, { icon: 'link', title: 'Share one link', text: 'Put your creator page in your bio and send people straight to the right offer.' }].map((item, index) => <article key={item.title} data-reveal><span className="journey-number">0{index + 1}</span><span className="journey-icon"><Icon name={item.icon as IconName} /></span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></div></section>

      <section className="creator-global" id="for-creators"><div className="landing-wrap global-grid"><div className="global-copy" data-reveal><span className="section-kicker">ROOTED IN INDIA. OPEN TO THE WORLD.</span><h2>Your next chapter<br />has <span>no postcode.</span></h2><p>Beauty creators in Mumbai. Fitness coaches in London. Food storytellers in Chennai. Educators with an audience everywhere.</p><p>We’re shaping Voxlae for influencers and independent creators in India and beyond, with space for different niches and different ways to build a business.</p><Link className="text-link" href={signupHref}>Build what’s next with us <Icon name="arrow" /></Link></div><div className="global-art" aria-hidden="true"><div className="global-orbit global-orbit--one" /><div className="global-orbit global-orbit--two" /><div className="global-orbit global-orbit--three" /><div className="global-core"><Icon name="globe" /></div><span className="global-city global-city--mumbai"><i />Mumbai</span><span className="global-city global-city--london"><i />London</span><span className="global-city global-city--chennai"><i />Chennai</span><span className="global-city global-city--ny"><i />New York</span><span className="global-city global-city--bengaluru"><i />Bengaluru</span><span className="global-art__note">YOUR COMMUNITY CAN BE ANYWHERE.</span></div></div></section>

      <section className="creator-toolkit" id="creator-toolkit"><div className="landing-wrap"><div className="creator-toolkit-intro"><div><span className="section-kicker">ALSO IN YOUR WORKSPACE</span><h2>Captions and<br /><span>post metrics.</span></h2></div><div><p>Build a comment-to-DM caption or calculate engagement for one post. Two additional tools in your Voxlae workspace.</p><Link href={isAuthenticated?'/influencer/tools':'/tools'} className="text-link">Explore more tools <Icon name="arrow" /></Link><span className="creator-toolkit-note">Included in your Voxlae subscription.</span></div></div><CreatorToolsCards workspace={isAuthenticated} /></div></section>

      <section className="creator-resource-strip"><div className="landing-wrap"><span className="resource-strip-icon"><Icon name="message" /></span><div><span className="section-kicker">THE NEXT STEP, MADE CLEAR</span><h2>A guide for your next move.</h2><p>Explore the tools, plan your first comment-to-DM workflow, or compare your options.</p></div><Link href="/guides/instagram-comment-to-dm">Read the setup guide <Icon name="arrow" /></Link></div></section>

      <section className="creator-section creator-faq" id="faq"><div className="landing-wrap faq-grid"><div data-reveal><span className="section-kicker">GOOD QUESTIONS.</span><h2>A little more<br /><span>before you jump in.</span></h2><p>What the current workspace includes, and what comes next.</p></div><div className="faq-list">{LANDING_FAQS.map((faq) => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><div><p>{faq.answer}</p></div></details>)}</div></div></section>

      <section className="creator-closing"><div className="landing-wrap" data-reveal><div className="closing-spark" aria-hidden="true"><Icon name="spark" /></div><span className="section-kicker">YOUR INFLUENCE. YOUR POSSIBILITIES.</span><h2>You’ve built a following.<br /><span>Let’s build what comes next.</span></h2><p>Build your Store, organize your recommendations and make the next “send me the link” easier.</p><Link href={signupHref} className="creator-button creator-button--primary">{ctaLabel}<Icon name="arrow" /></Link><span className="closing-note">Early access · Store and Instagram DM in one workspace.</span><div className="landing-resource-links"><Link href="/instagram-comment-to-dm">Instagram comment-to-DM</Link><Link href="/link-in-bio-store">Creator Store</Link><Link href="/tools/comment-keyword-generator">Caption tool</Link></div></div></section>
    </div>
  );
}
