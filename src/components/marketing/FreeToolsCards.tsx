import Link from 'next/link';
import { FREE_TOOLS } from '@/content/creator-tools';
import CreatorIcon from './CreatorIcon';

export default function FreeToolsCards({ workspace = false }: { workspace?: boolean }) {
  return <div className="ct-cards">{FREE_TOOLS.map(tool => <Link key={tool.slug} href={`${workspace ? '/influencer/tools' : '/tools'}/${tool.slug}`} className={`ct-card ct-card--${tool.accent}`}>
    <div className="ct-card__top"><span className="ct-icon"><CreatorIcon name={tool.icon} /></span><span className="ct-tool-label">FREE TOOL <span aria-hidden="true">↗</span></span></div>
    <h3>{tool.title}</h3><p>{tool.description}</p>
    <div className="ct-card__art ct-card__art--link" aria-hidden="true"><code>voxlae.com/r/K7M4PX</code><span><s>Your new video</s> → Your Store</span></div>
    <div className="ct-card__bottom"><span>{workspace ? tool.action : 'Explore the tool'}</span><CreatorIcon name="arrow" /></div>
  </Link>)}</div>;
}
