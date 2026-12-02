import Link from 'next/link';
import CreatorIcon from './CreatorIcon';
import CreatorToolsCards from './CreatorToolsCards';
import '@/styles/pages/CreatorTools.css';

export default function ToolsHub({ workspace = false }: { workspace?: boolean }) {
  return <div className={`ct-page ct-hub${workspace ? ' ct-page--workspace' : ''}`}>
    <header className="ct-hub__hero"><span className="ct-kicker"><CreatorIcon name="spark" /> CAPTIONS & POST METRICS</span><h1>Two more tools.<br /><span>For your everyday.</span></h1><p>Build a comment-to-DM caption or calculate engagement for one post. These helpers sit alongside Instagram DM and Store in your Voxlae subscription.</p><div className="ct-promise"><span><CreatorIcon name="check" /> One creator workspace</span><span><CreatorIcon name="check" /> {workspace ? 'Right in your workspace' : 'Part of your Voxlae subscription'}</span><span><CreatorIcon name="check" /> Made for your next idea</span></div><span className="ct-hub__decoration" aria-hidden="true">✳</span></header>
    <CreatorToolsCards workspace={workspace} headingLevel={2} />
    <aside className="ct-next"><span className="ct-icon"><CreatorIcon name="store" /></span><div><h2>Give your next idea somewhere to go.</h2><p>Bring your links and product picks together in your own creator Store.</p></div><Link href={workspace ? '/influencer/store' : '/link-in-bio-store'}>{workspace ? 'Open your Store' : 'Explore the Store'} <CreatorIcon name="arrow" /></Link></aside>
    <Link className="ct-text-link" href="/compare">Compare Voxlae <CreatorIcon name="arrow" /></Link>
  </div>;
}
