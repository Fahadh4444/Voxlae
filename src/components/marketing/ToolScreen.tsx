import Link from 'next/link';
import { CREATOR_TOOLS, type CreatorToolSlug } from '@/content/creator-tools';
import KeywordCaptionTool from './KeywordCaptionTool';
import EngagementCalculator from './EngagementCalculator';
import CreatorIcon from './CreatorIcon';
import '@/styles/pages/CreatorTools.css';
import WorkspaceAction from './WorkspaceAction';

export default function ToolScreen({ slug, workspace = false }: { slug: CreatorToolSlug; workspace?: boolean }) {
  const tool = CREATOR_TOOLS.find(tool => tool.slug === slug)!;
  const other = CREATOR_TOOLS.find(tool => tool.slug !== slug)!;
  const prefix = workspace ? '/influencer/tools' : '/tools';
  const caption = slug === 'comment-keyword-generator';
  return <article className={`ct-page ct-tool-page${workspace ? ' ct-page--workspace' : ''}`}>
    <nav className="ct-trail" aria-label="Breadcrumb"><Link href={prefix}>← More tools</Link><span aria-hidden="true">/</span><span>{tool.title}</span></nav>
    <header className="ct-tool-header"><div><span className="ct-kicker"><CreatorIcon name={tool.icon} /> CREATOR TOOL</span><h1>{tool.heading}</h1><p>{tool.description}</p></div><div className={`ct-tool-seal ct-tool-seal--${tool.accent}`}><CreatorIcon name="spark" /><strong>Made for your<br />next idea.</strong><span>PART OF VOXLAE</span></div></header>
    {workspace ? caption ? <KeywordCaptionTool /> : <EngagementCalculator /> : <section className="ct-product-intro"><div><span className="ct-kicker">IN YOUR VOXLAE SUBSCRIPTION</span><h2>One toolkit.<br/>More room to create.</h2><p>{caption?'Choose your resource, set your keyword and find a caption style that sounds like you. Copy the result into your next post and connect the conversation with a supported DM workflow.':'Look at the likes and comments on one post, calculate a follower-based rate, and understand the formula behind the number.'}</p><ul>{(caption?['Your own keyword and resource','Three caption styles','A live preview as you write']:['Manual counts from your post','A clear, visible formula','Context for what the result measures']).map(item=><li key={item}><CreatorIcon name="check"/>{item}</li>)}</ul><WorkspaceAction className="ct-primary-button" destination={`/influencer/tools/${slug}`} signedInLabel={caption?'Open caption builder':'Open calculator'}/><p className="ct-access-note">Included in Voxlae Creator. See <Link href="/pricing">current pricing and trial details</Link>. Workspace access may require an invitation.</p></div><div className="ct-product-example"><span className="ct-kicker">A LOOK INSIDE</span>{caption?<><div className="ct-example-caption"><CreatorIcon name="instagram"/><p>You asked for my everyday favourites — here it is! Comment <b>PICKS</b> and I’ll DM you the link.</p></div><div className="ct-example-tags"><span>Your keyword</span><span>Your style</span><span>Your next post</span></div></>:<><div className="ct-example-rate"><strong>10<span>%</span></strong><span>Follower-based rate</span></div><div className="ct-example-tags"><span>80 likes</span><span>20 comments</span><span>1,000 followers</span></div></>}<p>Illustrative output · Sample content</p></div></section>}
    <section className="ct-explain" aria-label="How to use this tool">{(caption ? [
      {icon:'message',title:'Give them a clear next step.',body:'Choose a memorable keyword and tell people exactly what you’re sharing.'},
      {icon:'link',title:'Have the link ready.',body:'Publish your resource or Store before inviting people to ask for it.'},
      {icon:'instagram',title:'Connect the conversation.',body:'Configure and test your Instagram DM automation separately, then post your caption.'},
    ] : [
      {icon:'instagram',title:'One post. One snapshot.',body:'Use the likes and comments from the same post, with a consistent measurement window.'},
      {icon:'chart',title:'Know what’s included.',body:'The formula uses likes and comments divided by followers. It leaves out saves, shares and reach.'},
      {icon:'message',title:'Keep the context.',body:'Rates can exceed 100% because non-followers and repeat commenters can interact too.'},
    ]).map(item=><div key={item.title}><span className="ct-icon"><CreatorIcon name={item.icon}/></span><h2>{item.title}</h2><p>{item.body}</p></div>)}</section>
    <aside className="ct-next"><span className="ct-icon"><CreatorIcon name={other.icon}/></span><div><span className="ct-kicker">ONE MORE FOR YOUR TOOLKIT</span><h2>{other.title}</h2><p>{other.description}</p></div><Link href={`${prefix}/${other.slug}`}>{other.action}<CreatorIcon name="arrow"/></Link></aside>
    {caption&&<Link className="ct-text-link" href="/guides/instagram-comment-to-dm">Read the comment-to-DM guide <CreatorIcon name="arrow"/></Link>}
  </article>;
}
