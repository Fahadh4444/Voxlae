import type { PublicStore, StoreDocument } from './types';

/** A local quality policy, not a search-engine requirement or a promise of indexing. */
export function storeIndexingIssues(document: StoreDocument, emailVerified: boolean): string[] {
  const issues: string[] = [];
  if (!emailVerified) issues.push('Verify your email address.');
  if (!document.displayName.trim()) issues.push('Add your display name.');
  if (document.bio.trim().length < 20) issues.push('Add a bio of at least 20 characters.');
  if (document.items.filter(item => item.visible && item.type !== 'heading' && item.title.trim() && item.url).length < 3) {
    issues.push('Add at least three visible links or product recommendations.');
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
          ...(document.avatarUrl ? { image: document.avatarUrl } : {}),
          sameAs: document.socials.map(social => social.url),
        },
      },
      ...(items.length ? [{
        '@type': 'ItemList', '@id': `${url}#links`, name: `${document.displayName}’s links and recommendations`,
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem', position: index + 1, name: item.title,
          url: `${url}/go/${item.id}`,
        })),
      }] : []),
    ],
  };
}
