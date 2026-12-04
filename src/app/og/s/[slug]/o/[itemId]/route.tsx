import { ImageResponse } from 'next/og';
import { getPublicOffer } from '@/domains/store/service';
import { STORE_THEMES, accentInk } from '@/domains/store/themes';
import { formatPrice, offerAction } from '@/domains/store/types';
import { offerKindLabel } from '@/domains/store/offers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; itemId: string }> }) {
  const { slug, itemId } = await params;
  const result = await getPublicOffer(slug, itemId);
  if (!result) return new Response('Offer not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  const { store, item } = result;
  const doc = store.document;
  const theme = STORE_THEMES.find(theme => theme.id === doc.appearance.theme) || STORE_THEMES[0];
  const accent = /^#[0-9a-f]{6}$/i.test(doc.appearance.accent) ? doc.appearance.accent : theme.accent;
  const price = item.offer ? formatPrice(item.offer.price, item.offer.currency) : '';
  // Published text only. Never fetch creator-supplied image URLs server-side.
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: 64, background: theme.background, color: theme.text, fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 72, height: 72, borderRadius: 36, background: accent, color: accentInk(accent), fontSize: 36 }}>{Array.from(doc.displayName)[0]?.toUpperCase()}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ fontSize: 30, fontWeight: 700 }}>{doc.displayName.slice(0, 50)}</div><div style={{ display: 'flex', fontSize: 22, color: theme.muted }}>voxlae.com/s/{slug}</div></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', fontSize: 24, letterSpacing: 2, textTransform: 'uppercase', color: theme.muted }}>{offerKindLabel(item).slice(0, 60)}</div>
        <div style={{ display: 'flex', fontSize: 62, fontWeight: 700, lineHeight: 1.15 }}>{item.title.slice(0, 80)}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', fontSize: 52, fontWeight: 700 }}>{price}</div>
        <div style={{ display: 'flex', padding: '20px 34px', borderRadius: 18, background: accent, color: accentInk(accent), fontSize: 30, fontWeight: 600 }}>{offerAction(item).slice(0, 30)}</div>
      </div>
    </div>,
    { width: 1200, height: 630, headers: { 'cache-control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  );
}
