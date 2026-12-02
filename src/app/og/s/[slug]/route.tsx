import { ImageResponse } from 'next/og';
import { getPublicStore } from '@/domains/store/service';
import { STORE_THEMES, accentInk } from '@/domains/store/themes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getPublicStore(slug);
  if (!store) return new Response('Store not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  const doc = store.document;
  const theme = STORE_THEMES.find(theme => theme.id === doc.appearance.theme) || STORE_THEMES[0];
  const accent = /^#[0-9a-f]{6}$/i.test(doc.appearance.accent) ? doc.appearance.accent : theme.accent;
  const items = doc.items.filter(item => item.visible && item.type !== 'heading').slice(0, 3);
  // Never fetch creator-supplied image URLs server-side.
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: 64, background: theme.background, color: theme.text, fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 96, height: 96, borderRadius: 48, background: accent, color: accentInk(accent), fontSize: 48 }}>{Array.from(doc.displayName)[0]?.toUpperCase()}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><div style={{ fontSize: 48, fontWeight: 700 }}>{doc.displayName.slice(0, 55)}</div><div style={{ display: 'flex', fontSize: 24, color: theme.muted }}>voxlae.com/s/{slug}</div></div>
      </div>
      <div style={{ fontSize: 28, lineHeight: 1.4 }}>{doc.bio.slice(0, 170) || 'Links, picks and recommendations.'}</div>
      <div style={{ display: 'flex', gap: 16 }}>{items.map(item => <div key={item.id} style={{ display: 'flex', flex: 1, padding: 22, borderRadius: 16, background: theme.surface, fontSize: 24 }}>{item.title.slice(0, 45)}</div>)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: theme.muted }}><span>Links & recommendations</span><span>Made with Voxlae</span></div>
    </div>,
    { width: 1200, height: 630, headers: { 'cache-control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  );
}
