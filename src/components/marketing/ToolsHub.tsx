import Link from 'next/link';
import CreatorIcon from './CreatorIcon';
import CreatorToolsCards from './CreatorToolsCards';
import FreeToolsCards from './FreeToolsCards';
import '@/styles/pages/CreatorTools.css';
import '@/styles/pages/ChangeableLinks.css';

export default function ToolsHub({ workspace = false }: { workspace?: boolean }) {
  return <div className={`ct-page ct-hub${workspace ? ' ct-page--workspace' : ''}`}>
    <header className="ct-hub__hero"><span className="ct-kicker"><CreatorIcon name="spark" /> LINKS, CAPTIONS & POST METRICS</span><h1>A few more tools.<br /><span>For your everyday.</span></h1><p>Make a link you can change after you print it, build a comment-to-DM caption, or calculate engagement for one post.</p><div className="ct-promise"><span><CreatorIcon name="check" /> One creator workspace</span><span><CreatorIcon name="check" /> Changeable links are free</span><span><CreatorIcon name="check" /> Made for your next idea</span></div><span className="ct-hub__decoration" aria-hidden="true">✳</span></header>
    <section className="ct-group" aria-labelledby="free-tools"><h2 className="ct-group__title" id="free-tools">Free tools</h2><p>Free with a Voxlae account. No plan needed.</p><FreeToolsCards workspace={workspace} /></section>
    <section className="ct-group" aria-labelledby="plan-tools"><h2 className="ct-group__title" id="plan-tools">In your subscription</h2><p>Included in Voxlae Creator, alongside Instagram DM and Store.</p><CreatorToolsCards workspace={workspace} headingLevel={3} /></section>
    <aside className="ct-next"><span className="ct-icon"><CreatorIcon name="store" /></span><div><h2>Give your next idea somewhere to go.</h2><p>Bring your links and product picks together in your own creator Store.</p></div><Link href={workspace ? '/influencer/store' : '/link-in-bio-store'}>{workspace ? 'Open your Store' : 'Explore the Store'} <CreatorIcon name="arrow" /></Link></aside>
    <Link className="ct-text-link" href="/compare">Compare Voxlae <CreatorIcon name="arrow" /></Link>
  </div>;
}
