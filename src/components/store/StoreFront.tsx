/* eslint-disable @next/next/no-img-element -- Creator-provided image URLs load directly in the browser; the server does not fetch arbitrary image origins. */
import Link from 'next/link';
import { formatPrice, isOfferType, offerAction, type StoreDocument, type StoreItem } from '@/domains/store/types';
import { storeThemeStyle } from '@/domains/store/themes';
import { offerKindLabel } from '@/domains/store/offers';
import '../../styles/pages/StoreFront.css';

type Props = { document: StoreDocument; slug: string; preview?: boolean; onOpenOffer?: (id: string) => void };

function OfferCardBody({ item }: { item: StoreItem }) {
  const price = item.offer ? formatPrice(item.offer.price, item.offer.currency) : '';
  return <>
    {item.imageUrl && <img className="sf-item__image" src={item.imageUrl} alt="" width={640} height={640} loading="lazy" />}
    <span className="sf-item__copy">
      <span className="sf-offer-kind">{offerKindLabel(item)}</span>
      <strong>{item.title}</strong>
      {item.description && <span className="sf-item__description">{item.description}</span>}
      <span className="sf-offer-row">{price && <span className="sf-offer-price">{price}</span>}<span className="sf-offer-action">{offerAction(item)}<span aria-hidden="true">→</span></span></span>
    </span>
  </>;
}

export default function StoreFront({ document, slug, preview = false, onOpenOffer }: Props) {
  const visible = document.items.filter(item => item.visible);
  return <div className={`sf-page sf-page--${document.appearance.background} sf-page--desk-${document.appearance.desktop || 'centered'}${preview ? ' sf-page--preview' : ''}`} style={storeThemeStyle(document)}>
    {document.coverUrl && <div className="sf-cover"><img src={document.coverUrl} alt="" /></div>}
    <div className={`sf-inner sf-inner--${document.appearance.layout}`}>
      <header className="sf-profile">{document.avatarUrl ? <img className="sf-avatar" src={document.avatarUrl} alt="" /> : <span className="sf-avatar sf-avatar--initial" aria-hidden="true">{Array.from(document.displayName || 'V')[0].toUpperCase()}</span>}<h1>{document.displayName || 'Your name'}</h1>{document.bio && <p>{document.bio}</p>}
        {document.socials.length > 0 && <nav className="sf-socials" aria-label="Social profiles">{document.socials.map(social => preview ? <span key={social.platform}>{social.platform}</span> : <a key={social.platform} href={social.url} target="_blank" rel="noopener noreferrer nofollow ugc">{social.platform}<span className="sf-sr-only"> (opens in a new tab)</span></a>)}</nav>}
      </header>
      <div className={`sf-content sf-content--${document.appearance.layout} sf-buttons--${document.appearance.buttons}`}>
        {visible.map(item => {
          if (item.type === 'heading') return <h2 className="sf-section-title" key={item.id}>{item.title}</h2>;
          if (isOfferType(item.type)) {
            const className = `sf-item sf-item--offer sf-item--${item.type}`;
            // Offers open their own detail page; the buy action there goes to checkout.
            if (preview) return onOpenOffer
              ? <button type="button" key={item.id} className={className} onClick={() => onOpenOffer(item.id)}><OfferCardBody item={item} /></button>
              : <div key={item.id} className={className}><OfferCardBody item={item} /></div>;
            return <Link key={item.id} className={className} href={`/s/${slug}/o/${item.id}`}><OfferCardBody item={item} /></Link>;
          }
          return <a key={item.id} className={`sf-item sf-item--${item.type}`} href={preview ? undefined : `/s/${slug}/go/${item.id}`} target={preview ? undefined : '_blank'} rel={`noopener noreferrer nofollow ugc${item.type === 'product' ? ' sponsored' : ''}`}>
            {item.imageUrl && <img className="sf-item__image" src={item.imageUrl} alt="" width={640} height={640} loading="lazy" />}
            <span className="sf-item__copy"><strong>{item.title}</strong>{item.description && <span className="sf-item__description">{item.description}</span>}{item.type === 'product' && <span className="sf-item__product-action">{item.priceLabel || 'Explore product'}<span aria-hidden="true">↗</span></span>}</span>
            {item.type === 'link' && <span className="sf-item__arrow" aria-hidden="true">↗</span>}
            {!preview && <span className="sf-sr-only"> (opens in a new tab)</span>}
          </a>;
        })}
      </div>
      {visible.length === 0 && <p className="sf-empty">{preview ? 'Your links, recommendations and offers will appear here.' : 'New things are on their way.'}</p>}
      {document.settings.showBranding && <footer className="sf-footer">{preview ? <span>Made with <b>Voxlae</b></span> : <Link href="/">Made with <b>Voxlae</b></Link>}</footer>}
    </div>
  </div>;
}
