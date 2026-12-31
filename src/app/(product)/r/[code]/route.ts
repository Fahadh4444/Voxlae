import { after, NextResponse } from 'next/server';
import { countScan, isCountableScan, resolveLink } from '@/domains/links/service';
import { normalizeCode } from '@/domains/links/validation';

/** A small self-contained page: scans arrive on phones, often on slow connections. */
function message(title: string, body: string, status: number) {
  return new NextResponse(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Voxlae</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf8f3;color:#13213a;font:16px/1.7 system-ui,sans-serif}main{max-width:380px;padding:32px;text-align:center}h1{font-size:28px;line-height:1.25;letter-spacing:-.03em;margin:0 0 12px}p{margin:0 0 24px;color:#56627a}a{color:#a9512a}</style></head><body><main><h1>${title}</h1><p>${body}</p><a href="/">Go to Voxlae</a></main></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

/**
 * Opens a changeable link. 302 with no-store, never a permanent redirect: phones would remember the
 * old destination and the owner's next change would not reach them.
 */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  if (!code) return message('This link isn’t here', 'Check the address and try again.', 404);
  let result: Awaited<ReturnType<typeof resolveLink>>;
  try { result = await resolveLink(code); }
  catch { return message('Something went wrong', 'We couldn’t open this link right now. Please try again in a moment.', 503); }
  if ('unavailable' in result) return result.unavailable === 'paused'
    ? message('This link is paused', 'Its owner has switched it off for now. Try again later.', 404)
    : message('This link isn’t here', 'It may have been removed. Check the address and try again.', 404);
  // Counting must never slow down or break the redirect.
  if (isCountableScan(request)) after(() => countScan(code).catch(() => console.warn('[links] scan not counted')));
  return NextResponse.redirect(result.destination, { status: 302, headers: { 'cache-control': 'no-store', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-robots-tag': 'noindex' } });
}
