import type { MetadataRoute } from 'next';
import { listPublicStoreSlugs } from '@/domains/store/service';
import { MARKETING_PAGES } from '@/content/marketing';
import { SITE_URL } from '@/lib/env';

// Rendered per request: published Stores appear immediately, and builds never need database access.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let stores: Awaited<ReturnType<typeof listPublicStoreSlugs>> = [];
  try { stores = await listPublicStoreSlugs(); }
  catch { console.warn('[sitemap] store slugs unavailable; serving static entries'); }
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    ...Object.entries(MARKETING_PAGES).map(([path, page]) => ({ url: `${SITE_URL}/${path}`, lastModified: page.updatedAt, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${SITE_URL}/tools`, lastModified: '2026-11-12', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/compare`, lastModified: '2026-11-12', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/pricing`, lastModified: '2026-12-05', changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: '2026-12-05', changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: '2026-12-05', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/refund-policy`, lastModified: '2026-12-05', changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/shipping-policy`, lastModified: '2026-12-05', changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/tools/comment-keyword-generator`, lastModified: '2026-11-12', changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/tools/engagement-rate-calculator`, lastModified: '2026-11-12', changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/tools/changeable-links`, lastModified: '2026-12-31', changeFrequency: 'monthly', priority: 0.6 },
    ...stores.map(({ slug, updatedAt }) => ({ url: `${SITE_URL}/s/${slug}`, lastModified: updatedAt, changeFrequency: 'weekly' as const, priority: 0.7 })),
  ];
}
