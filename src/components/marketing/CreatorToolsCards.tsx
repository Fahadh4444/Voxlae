import Link from 'next/link';
import { CREATOR_TOOLS } from '@/content/creator-tools';
import CreatorIcon from './CreatorIcon';
import '@/styles/pages/CreatorTools.css';

export default function CreatorToolsCards({ workspace = false, headingLevel = 3 }: { workspace?: boolean; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return <div className="ct-cards">{CREATOR_TOOLS.map(tool => <Link key={tool.slug} href={`${workspace ? '/influencer/tools' : '/tools'}/${tool.slug}`} className={`ct-card ct-card--${tool.accent}`}>
    <div className="ct-card__top"><span className="ct-icon"><CreatorIcon name={tool.icon} /></span><span className="ct-tool-label">CREATOR TOOL <span aria-hidden="true">↗</span></span></div>
    <Heading>{tool.title}</Heading><p>{tool.description}</p>
    {tool.accent === 'peach' ? <div className="ct-card__art ct-card__art--caption" aria-hidden="true"><span className="ct-art-label">YOUR NEXT CAPTION</span><p>Love these finds?<br />Comment <b>PICKS</b> and I’ll<br />send you the link.</p><span className="ct-comment-chip"><CreatorIcon name="message" /> PICKS <i>↗</i></span></div> : <div className="ct-card__art ct-card__art--rate" aria-hidden="true"><div className="ct-art-ring"><strong>10<span>%</span></strong><span>Sample post</span></div><div className="ct-art-counts"><span><b>1,000</b>followers</span><span><b>80</b>likes</span><span><b>20</b>comments</span></div></div>}
    <div className="ct-card__bottom"><span>{workspace ? tool.action : 'Explore the tool'}</span><CreatorIcon name="arrow" /></div>
  </Link>)}</div>;
}
