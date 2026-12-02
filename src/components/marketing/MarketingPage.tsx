import type { Metadata } from 'next';
import Link from 'next/link';
import MainLayout from '@/components/layout/MainLayout';
import { MARKETING_PAGES } from '@/content/marketing';
import { SITE_URL } from '@/lib/env';
import CreatorIcon from './CreatorIcon';
import ProductPreview from './ProductPreview';
import WorkspaceAction from './WorkspaceAction';
import '@/styles/pages/Marketing.css';

export function marketingMetadata(path: string): Metadata {
  const page = MARKETING_PAGES[path];
  return {
    title: { absolute: page.title }, description: page.description,
    alternates: { canonical: `/${path}` }, robots: { index: true, follow: true },
    openGraph: { type: 'website', title: page.title, description: page.description, url: `/${path}`, images: [{url:`/og/marketing/${path.replaceAll('/', '--')}`,width:1200,height:630,alt:page.heading}] },
    twitter: { card: 'summary_large_image', title: page.title, description: page.description, images: [`/og/marketing/${path.replaceAll('/', '--')}`] },
  };
}

export default function MarketingPage({ path }: { path: string }) {
  const page = MARKETING_PAGES[path];
  const guide=path.startsWith('guides/');
  const store=path==='link-in-bio-store';
  const comparison=page.comparison;
  const kind=comparison?'compare':guide?'guide':store?'store':'dm';
  const updatedLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(page.updatedAt));
  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', url: `${SITE_URL}/${path}`, name: page.title, description: page.description, dateModified: page.updatedAt, about: { '@type': 'Organization', name: 'Voxlae', url: SITE_URL } };
  const highlights=store?['24 themes','3 layouts','Your own public address']:comparison?['Your own Store','Instagram DM','Your creator business']:['Your own replies','A link worth sharing','One creator workspace'];
  const related=[{path:'link-in-bio-store',icon:'store',label:'YOUR OWN STOREFRONT',title:'A home for what you share.'},{path:'instagram-comment-to-dm',icon:'message',label:'INSTAGRAM DM',title:'Keep the conversation going.'},{path:'guides/instagram-comment-to-dm',icon:'book',label:'THE PRACTICAL GUIDE',title:'Plan your first workflow.'}].filter(item=>item.path!==path).slice(0,2);
  return <MainLayout><article className={`mk-page mk-page--${kind}`}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,'\\u003c')}} />
    <div className="mk-hero-wrap"><header className="mk-hero"><div className="mk-hero__copy"><Link className="mk-back" href="/compare">← Compare</Link><span className="mk-eyebrow"><i/>{comparison?`${comparison.competitor.toUpperCase()} COMPARISON`:page.eyebrow}</span><h1>{page.heading}</h1><p className="mk-lead">{page.answer}</p><div className="mk-actions"><WorkspaceAction destination={store?'/influencer/store':guide||!comparison?'/influencer/automations':'/influencer/dashboard'} signedInLabel={store?'Open your Store':guide||!comparison?'Open Instagram DM':'Open your workspace'}/>
<a className="mk-secondary" href={comparison?'#comparison':'#details'}>{comparison?'See the comparison':guide?'Read the guide':'Take a closer look'}<span aria-hidden="true">↓</span></a></div><p className="mk-availability">{guide?'A practical starting point for your next post.':'Early access · Availability depends on account access.'}</p></div><ProductPreview kind={kind} competitor={comparison?.competitor}/></header></div>
    <div className="mk-highlights"><div>{highlights.map(highlight=><span key={highlight}><CreatorIcon name="check"/>{highlight}</span>)}</div><span>Updated <time dateTime={page.updatedAt}>{updatedLabel}</time></span></div>
    <div className="mk-content">
      {comparison&&<section className="mk-comparison" id="comparison"><div className="mk-section-heading"><div><span className="mk-eyebrow">THE DETAILS THAT MATTER</span><h2>See what you can build with Voxlae.</h2></div><p>Your conversations, recommendations and identity.<br/>See how the tools support your workflow.</p></div><div className="mk-table-shell"><div className="mk-table-scroll" role="region" aria-label="Feature comparison" tabIndex={0}><table><caption>Voxlae and {comparison.competitor} · Features checked {updatedLabel}</caption><thead><tr><th scope="col">Your workflow</th><th scope="col"><span>Voxlae</span><small>Creator workspace</small></th><th scope="col"><span>{comparison.competitor}</span><small>Compare your options</small></th></tr></thead><tbody>{comparison.rows.map(row=><tr key={row[0]}><th scope="row">{row[0]}</th><td>{row[1]}</td><td>{row[2]}</td></tr>)}</tbody></table></div></div><p className="mk-source-note">Official sources: {comparison.sources.map((source,index)=><span key={source.url}>{index>0?' · ':''}<a href={source.url}>{source.label}</a></span>)}. Features and eligibility can change.</p></section>}
      <div className={guide?'mk-guide-layout':comparison?'mk-fit-grid':'mk-features'} id="details">
        {guide&&<aside className="mk-guide-nav"><span className="mk-eyebrow">YOUR NEXT FIVE STEPS</span><h2>From an idea<br/>to a useful link.</h2><nav aria-label="Guide contents">{page.sections.map((section,index)=><a key={section.heading} href={`#detail-${index+1}`}><span>0{index+1}</span>{section.heading.replace(/^\d+\. /,'')}</a>)}</nav><Link href="/tools/comment-keyword-generator">Try the caption tool <CreatorIcon name="arrow"/></Link></aside>}
        <div className={guide?'mk-guide-steps':comparison?'mk-fit-cards':'mk-feature-list'}>{page.sections.map((section,index)=><section className={`mk-detail${comparison&&index===2?' mk-detail--wide':''}`} key={section.heading} id={`detail-${index+1}`}><div className="mk-detail__number">{guide?'STEP ':''}0{index+1}<span aria-hidden="true">{comparison?'↗':'✳'}</span></div><div className="mk-detail__copy"><h2>{section.heading.replace(/^\d+\. /,'')}</h2><p>{section.body}</p>{section.points&&<ul>{section.points.map(point=><li key={point}><CreatorIcon name="check"/>{point}</li>)}</ul>}{!comparison&&!guide&&index===0&&<Link className="mk-inline-link" href={store?'/tools':'/tools/comment-keyword-generator'}>{store?'Explore more tools':'Find the words for your next post'}<CreatorIcon name="arrow"/></Link>}</div>{!comparison&&!guide&&<div className="mk-feature-token" aria-hidden="true"><CreatorIcon name={(store?['store','spark','chart','link']:['message','store','check'])[index% (store?4:3)]}/><span>{(store?['Your picks. One place.','Make it feel like you.','Learn from every click.','A little room to grow.']:['Your words. Your workflow.','Give the link a home.','Start with a good connection.'])[index]}</span></div>}</section>)}</div>
      </div>
      <section className="mk-faq-section"><div><span className="mk-eyebrow">BEFORE YOUR NEXT CHAPTER</span><h2>A few things<br/>worth knowing.</h2><p>Clear answers, so you can decide<br/>what works for you.</p></div><div className="mk-faq">{page.faqs.map(faq=><details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</div></section>
      <aside className="mk-closing"><div className="mk-closing__copy"><span className="mk-eyebrow">YOUR INFLUENCE. YOUR OWN BUSINESS.</span><h2>You’ve built the audience.<br/><span>Make your next move.</span></h2><p>Bring your links, recommendations and Instagram conversations into your own creator workspace.</p><WorkspaceAction destination="/influencer/dashboard" signedInLabel="Open your workspace"/></div><span className="mk-closing__spark" aria-hidden="true">✳</span></aside>
      <nav className="mk-related" aria-label="Related resources"><div className="mk-section-heading"><h2>Keep exploring.</h2><Link href="/compare">All comparisons <CreatorIcon name="arrow"/></Link></div><div className="mk-related-grid">{related.map(item=><Link href={`/${item.path}`} key={item.path}><span className="mk-resource-icon"><CreatorIcon name={item.icon}/></span><div><span>{item.label}</span><h3>{item.title}</h3></div><CreatorIcon name="arrow"/></Link>)}</div></nav>
    </div>
  </article></MainLayout>;
}
