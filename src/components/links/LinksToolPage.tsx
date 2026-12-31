import Link from 'next/link';
import CreatorIcon from '@/components/marketing/CreatorIcon';
import WorkspaceAction from '@/components/marketing/WorkspaceAction';
import { FREE_TOOLS } from '@/content/creator-tools';
import { MAX_LINKS_PER_ACCOUNT } from '@/domains/links/types';
import ChangeableLinks from './ChangeableLinks';
import '@/styles/pages/CreatorTools.css';
import '@/styles/pages/ChangeableLinks.css';

const tool = FREE_TOOLS[0];

/** The free changeable-links tool: an explanation for visitors, the working tool inside the workspace. */
export default function LinksToolPage({ workspace = false }: { workspace?: boolean }) {
  return <article className={`ct-page ct-tool-page${workspace ? ' ct-page--workspace' : ''}`}>
    <nav className="ct-trail" aria-label="Breadcrumb"><Link href={workspace ? '/influencer/tools' : '/tools'}>← More tools</Link><span aria-hidden="true">/</span><span>{tool.title}</span></nav>
    <header className="ct-tool-header"><div><span className="ct-kicker"><CreatorIcon name="link" /> FREE TOOL</span><h1>{tool.heading}</h1><p>{tool.description}</p></div></header>
    {workspace ? <ChangeableLinks /> : <section className="ct-product-intro">
      <div><h2>Print it today.<br />Change it later.</h2><p>A printed QR code can’t be edited, but the link inside it can lead somewhere new. Put one on clothing, packaging, a poster or a business card, then change where it goes from your workspace.</p>
        <ul>{['The same link, with a destination you can edit', 'Pause it, or see how many times it was opened', `Up to ${MAX_LINKS_PER_ACCOUNT} links, free with an account`].map(item => <li key={item}><CreatorIcon name="check" />{item}</li>)}</ul>
        <WorkspaceAction className="ct-primary-button" destination="/influencer/tools/changeable-links" signedInLabel="Open your links" />
        <p className="ct-access-note">No plan needed. Workspace access may currently require an invitation.</p></div>
      <div className="ct-product-example"><span className="ct-kicker">HOW IT WORKS</span><div className="cl-example"><code>voxlae.com/r/K7M4PX</code><span aria-hidden="true">↓</span><p><s>Last month: your new video</s></p><p>This month: your Store</p></div><p>Illustrative example</p></div>
    </section>}
    <section className="ct-explain" aria-label="Good to know">{[
      { icon: 'link', title: 'Make the link first.', body: 'Create your link and choose where it goes. Open it once to check it.' },
      { icon: 'store', title: 'Then make the QR code.', body: 'The free QR code tool on SystemDecoder turns your link into a file ready for print.' },
      { icon: 'check', title: 'Test before you print.', body: 'Scan a paper copy at real size with more than one phone.' },
    ].map(item => <div key={item.title}><span className="ct-icon"><CreatorIcon name={item.icon} /></span><h2>{item.title}</h2><p>{item.body}</p></div>)}</section>
    <p className="cl-report">Got a suspicious Voxlae link? <Link href="/report-link">Report it</Link>.</p>
  </article>;
}
