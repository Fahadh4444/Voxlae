import { isOfferType, type PublicStore, type StoreDocument, type StoreItem } from './types';

/** A local quality policy, not a search-engine requirement or a promise of indexing. */
export function storeIndexingIssues(document: StoreDocument, emailVerified: boolean): string[] {
  const issues: string[] = [];
  if (!emailVerified) issues.push('Verify your email address.');
  if (!document.displayName.trim()) issues.push('Add your display name.');
  if (document.bio.trim().length < 20) issues.push('Add a bio of at least 20 characters.');
  if (document.items.filter(item => item.visible && item.type !== 'heading' && item.title.trim() && item.url).length < 3) {
    issues.push('Add at least three visible links, recommendations or offers.');
  }
  return issues;
}

export function storeStructuredData(store: PublicStore, siteUrl: string) {
  const { document, slug } = store;
  const url = `${siteUrl}/s/${slug}`;
  const items = document.items.filter(item => item.visible && item.type !== 'heading');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage', '@id': `${url}#profile`, url,
        name: document.settings.title || document.displayName,
        dateModified: store.publishedAt,
        mainEntity: {
          '@type': 'Person', '@id': `${url}#creator`, name: document.displayName,
          url, description: document.bio,
          ...(document.avatarUrl && !document.avatarUrl.startsWith('data:') ? { image: document.avatarUrl.startsWith('/') ? `${siteUrl}${document.avatarUrl}` : document.avatarUrl } : {}),
          sameAs: document.socials.map(social => social.url),
        },
      },
      ...(items.length ? [{
        '@type': 'ItemList', '@id': `${url}#links`, name: `${document.displayName}’s links and recommendations`,
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem', position: index + 1, name: item.title,
          url: isOfferType(item.type) ? `${url}/o/${item.id}` : `${url}/go/${item.id}`,
        })),
      }] : []),
    ],
  };
}

/** Product (digital) or Service (1:1 session) data for an offer page. */
export function offerStructuredData(store: PublicStore, item: StoreItem, siteUrl: string) {
  const storeUrl = `${siteUrl}/s/${store.slug}`;
  const url = `${storeUrl}/o/${item.id}`;
  const offer = item.offer;
  const creator = { '@type': 'Person', '@id': `${storeUrl}#creator`, name: store.document.displayName, url: storeUrl };
  const offers = offer && offer.price !== null ? { '@type': 'Offer', url, price: (offer.price / 100).toFixed(2), priceCurrency: offer.currency, availability: 'https://schema.org/InStock' } : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': item.type === 'session' ? 'Service' : 'Product',
    '@id': `${url}#offer`, url, name: item.title,
    ...(item.description || offer?.details ? { description: (item.description || offer?.details || '').slice(0, 500) } : {}),
    ...(item.imageUrl && !item.imageUrl.startsWith('data:') ? { image: item.imageUrl.startsWith('/') ? `${siteUrl}${item.imageUrl}` : item.imageUrl } : {}),
    ...(item.type === 'session' ? { provider: creator, serviceType: '1:1 session' } : { brand: { '@type': 'Brand', name: store.document.displayName } }),
    ...(offers ? { offers } : {}),
  };
}
