/* eslint-disable @next/next/no-img-element -- Creator-provided image URLs load directly in the browser; the server does not fetch arbitrary image origins. */
import Link from 'next/link';
import { formatPrice, offerAction, type StoreDocument, type StoreItem } from '@/domains/store/types';
import { storeThemeStyle } from '@/domains/store/themes';
import { checkoutHost, includesList, offerKindLabel } from '@/domains/store/offers';
import '../../styles/pages/StoreFront.css';

type Props = { document: StoreDocument; slug: string; item: StoreItem; preview?: boolean; onBack?: () => void };

/**
 * Detail page for a digital product or 1:1 session. Until native checkout exists, the buy
 * action goes through the tracked redirect to the creator's own checkout or booking link.
 */
export default function StoreOffer({ document, slug, item, preview = false, onBack }: Props) {
  const offer = item.offer;
  const session = item.type === 'session';
  const price = offer ? formatPrice(offer.price, offer.currency) : '';
  const action = offerAction(item);
  const host = checkoutHost(item.url);
  const includes = includesList(offer?.includes || '');
  const checkout = `/s/${slug}/go/${item.id}`;
  const initial = Array.from(document.displayName || 'V')[0].toUpperCase();
  const cta = (extra: string) => preview
    ? <span className={`sf-offer-cta ${extra}`}>{action}<span aria-hidden="true">→</span></span>
    : <a className={`sf-offer-cta ${extra}`} href={checkout} rel="nofollow">{action}<span aria-hidden="true">→</span></a>;
  const back = preview
    ? (onBack ? <button type="button" className="sf-offer-back" onClick={onBack}><span aria-hidden="true">←</span> {document.displayName || 'Store'}</button> : null)
    : <Link className="sf-offer-back" href={`/s/${slug}`}><span aria-hidden="true">←</span> {document.displayName}</Link>;
  const facts: { label: string; value: string }[] = session
    ? [{ label: 'Length', value: offer?.durationMinutes ? `${offer.durationMinutes} minutes` : '' }, { label: 'Meeting', value: offer?.meeting === 'Other' ? '' : offer?.meeting || '' }]
    : [{ label: 'Format', value: offer?.format || '' }, { label: 'Delivery', value: 'Digital' }];
  const shownFacts = facts.filter(fact => fact.value);

  return <div className={`sf-page sf-page--${document.appearance.background}${preview ? ' sf-page--preview' : ''}`} style={storeThemeStyle(document)}>
    <div className="sf-offer">
      {back && <nav className="sf-offer-nav" aria-label="Store">{back}</nav>}
      {preview && !item.visible && <p className="sf-offer-hidden">Hidden · this page isn’t public until you show it in your Store.</p>}
      <article className="sf-offer__layout">
        <div className={`sf-offer__media${item.imageUrl ? '' : ' sf-offer__media--empty'}`}>
          {item.imageUrl ? <img src={item.imageUrl} alt="" width={800} height={800} /> : <span aria-hidden="true">{session ? '1:1' : initial}</span>}
        </div>
        <div className="sf-offer__summary">
          <span className="sf-offer-kind">{offerKindLabel(item)}</span>
          <h1>{item.title || (session ? 'Your session' : 'Your product')}</h1>
          {item.description && <p className="sf-offer__lede">{item.description}</p>}
          {shownFacts.length > 0 && <dl className="sf-offer__facts">{shownFacts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
          <div className="sf-offer__buy">
            {price && <span className="sf-offer__price">{price}</span>}
            {cta('sf-offer-cta--main')}
          </div>
          {host && <p className="sf-offer__note">{offer?.price === 0 ? (session ? `You’ll book on ${host}.` : `You’ll get it on ${host}.`) : session ? `You’ll choose a time and pay on ${host}.` : `You’ll complete your purchase on ${host}.`}</p>}
        </div>
      </article>
      {offer?.details && <section className="sf-offer__section"><h2>{session ? 'About this session' : 'About this product'}</h2><p>{offer.details}</p></section>}
      {includes.length > 0 && <section className="sf-offer__section"><h2>{session ? 'What we’ll cover' : 'What’s included'}</h2><ul className="sf-offer__list">{includes.map((line, index) => <li key={index}>{line}</li>)}</ul></section>}
      {offer?.policy && <section className="sf-offer__section"><h2>{session ? 'Rescheduling and cancellation' : 'Refunds'}</h2><p>{offer.policy}</p></section>}
      <aside className="sf-offer__creator">
        {document.avatarUrl ? <img className="sf-offer__avatar" src={document.avatarUrl} alt="" /> : <span className="sf-offer__avatar sf-avatar--initial" aria-hidden="true">{initial}</span>}
        <span className="sf-offer__creator-text"><small>{session ? 'Hosted by' : 'Created by'}</small><strong>{document.displayName}</strong></span>
        {!preview && <Link href={`/s/${slug}`}>Visit store</Link>}
      </aside>
      {document.settings.showBranding && <footer className="sf-footer">{preview ? <span>Made with <b>Voxlae</b></span> : <Link href="/">Made with <b>Voxlae</b></Link>}</footer>}
    </div>
    <div className="sf-offer-bar" aria-hidden={preview || undefined}>
      <span className="sf-offer-bar__text"><strong>{item.title}</strong>{price && <span>{price}</span>}</span>
      {cta('sf-offer-cta--bar')}
    </div>
  </div>;
}
