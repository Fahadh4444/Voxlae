/* eslint-disable @next/next/no-img-element -- Creator-provided image URLs load directly in the browser; the server does not fetch arbitrary image origins. */
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { StoreDocument } from '@/domains/store/types';
import { STORE_THEMES,STORE_FONTS,accentInk } from '@/domains/store/themes';
import '../../styles/pages/StoreFront.css';
export default function StoreFront({document,slug,preview=false}:{document:StoreDocument;slug:string;preview?:boolean}) {
  const theme=STORE_THEMES.find(theme=>theme.id===document.appearance.theme)||STORE_THEMES[0];
  const accent=/^#[0-9a-f]{6}$/i.test(document.appearance.accent)?document.appearance.accent:theme.accent;
  const font=STORE_FONTS.find(font=>font.id===document.appearance.font)||STORE_FONTS[0];
  const variables={'--sf-bg':theme.background,'--sf-card':theme.surface,'--sf-text':theme.text,'--sf-muted':theme.muted,'--sf-accent':accent,'--sf-on-accent':accentInk(accent),'--sf-font':font.css,'--sf-radius':({square:'0px',soft:'12px',round:'24px',pill:'40px'})[document.appearance.corners]} as CSSProperties;
  return <div className={`sf-page sf-page--${document.appearance.background}${preview?' sf-page--preview':''}`} style={variables}>
    {document.coverUrl && <div className="sf-cover"><img src={document.coverUrl} alt="" /></div>}
    <div className={`sf-inner sf-inner--${document.appearance.layout}`}>
      <header className="sf-profile">{document.avatarUrl ? <img className="sf-avatar" src={document.avatarUrl} alt="" /> : <span className="sf-avatar sf-avatar--initial" aria-hidden="true">{Array.from(document.displayName||'V')[0].toUpperCase()}</span>}<h1>{document.displayName||'Your name'}</h1>{document.bio && <p>{document.bio}</p>}
        {document.socials.length>0 && <nav className="sf-socials" aria-label="Social profiles">{document.socials.map(social=>preview ? <span key={social.platform}>{social.platform}</span> : <a key={social.platform} href={social.url} target="_blank" rel="noopener noreferrer nofollow ugc">{social.platform}<span className="sf-sr-only"> (opens in a new tab)</span></a>)}</nav>}
      </header>
      <div className={`sf-content sf-content--${document.appearance.layout} sf-buttons--${document.appearance.buttons}`}>
        {document.items.filter(item=>item.visible).map(item=>item.type==='heading' ? <h2 className="sf-section-title" key={item.id}>{item.title}</h2> : <a key={item.id} className={`sf-item sf-item--${item.type}`} href={preview?undefined:`/s/${slug}/go/${item.id}`} target={preview?undefined:'_blank'} rel={`noopener noreferrer nofollow ugc${item.type==='product'?' sponsored':''}`}>
          {item.imageUrl && <img className="sf-item__image" src={item.imageUrl} alt="" width={640} height={640} loading="lazy" />}
          <span className="sf-item__copy"><strong>{item.title}</strong>{item.description && <span className="sf-item__description">{item.description}</span>}{item.type==='product' && <span className="sf-item__product-action">{item.priceLabel||'Explore product'}<span aria-hidden="true">↗</span></span>}</span>
          {item.type==='link' && <span className="sf-item__arrow" aria-hidden="true">↗</span>}
        </a>)}
      </div>
      {document.items.filter(item=>item.visible).length===0 && <p className="sf-empty">{preview?'Your links and product picks will appear here.':'New things are on their way.'}</p>}
      {document.settings.showBranding && <footer className="sf-footer">{preview?<span>Made with <b>Voxlae</b></span>:<Link href="/">Made with <b>Voxlae</b></Link>}</footer>}
    </div>
  </div>;
}
