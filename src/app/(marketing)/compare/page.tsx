import type { Metadata } from 'next';
import Link from 'next/link';
import MainLayout from '@/components/layout/MainLayout';
import CreatorIcon from '@/components/marketing/CreatorIcon';
import { MARKETING_PAGES } from '@/content/marketing';
import '@/styles/pages/Marketing.css';

export const metadata: Metadata = {title:'Compare Voxlae',description:'Explore Voxlae’s creator Store and Instagram DM tools, follow a practical setup guide, and compare the tools for your creator business.',alternates:{canonical:'/compare'},openGraph:{title:'Your next chapter starts here | Voxlae',description:'Creator guides, product walkthroughs and considered comparisons.',url:'/compare'}};

export default function Page() {
  return <MainLayout className="vx-public-resource-layout"><div className="mk-resources"><header className="mk-resources__header"><span className="mk-eyebrow"><CreatorIcon name="book"/> COMPARE VOXLAE</span><h1>Your creator business.<br/><span>See why Voxlae fits.</span></h1><p>Explore how Voxlae brings Instagram DM and your own Store into one workspace, with your content and identity at the centre.</p></header>

    <section><div className="mk-section-heading"><div><span className="mk-eyebrow">BUILT FOR YOUR NEXT CHAPTER</span><h2>Voxlae, compared.</h2></div><p>A closer look at the features<br/>behind your creator workflow.</p></div><div className="mk-comparison-cards">{['manychat-alternative','linktree-alternative','compare/voxlae-vs-linkdm'].map(path=>{const page=MARKETING_PAGES[path];return <Link key={path} href={`/${path}`}><span className="mk-compare-mini">V<span>↔</span>{page.comparison!.competitor[0]}</span><span className="mk-eyebrow">THE WORKFLOW COMPARISON</span><h3>Voxlae vs {page.comparison!.competitor}</h3><p>See how Voxlae’s Store and Instagram DM tools fit your creator business.</p><span className="mk-inline-link">Explore the differences<CreatorIcon name="arrow"/></span></Link>;})}</div></section>
    <Link className="mk-featured-guide" href="/guides/instagram-comment-to-dm"><div><span className="mk-eyebrow">GET STARTED WITH VOXLAE</span><h2>From a comment keyword<br/>to a useful link.</h2><p>Five steps to plan, configure and test your next creator workflow.</p><span className="mk-inline-link">Read the guide <CreatorIcon name="arrow"/></span></div><div className="mk-guide-graphic" aria-hidden="true"><span><CreatorIcon name="message"/>PICKS, please!</span><span>↓</span><span>Here’s the collection <CreatorIcon name="link"/></span></div></Link>
    <aside className="mk-tool-banner"><span className="mk-resource-icon"><CreatorIcon name="spark"/></span><div><h2>A little help for your everyday.</h2><p>Explore the caption builder and engagement calculator included in Voxlae.</p></div><Link href="/tools">Explore more tools<CreatorIcon name="arrow"/></Link></aside>
  </div></MainLayout>;
}
