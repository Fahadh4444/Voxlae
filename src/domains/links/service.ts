import { createHmac, randomInt } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { reserve } from '@/lib/ratelimit';
import { MAX_LINKS_PER_ACCOUNT, type AdminLink, type ChangeableLink, type LinkStatus, type ReportReason } from './types';
import { CODE_ALPHABET, CODE_LENGTH } from './validation';

export class LinkError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
type LinkRow = { [key: string]: unknown; code: string; label: string; destination: string; status: LinkStatus; scans: string | number; created_at: string; updated_at: string };
const serialize = (row: LinkRow): ChangeableLink => ({
  code: row.code, label: row.label, destination: row.destination, status: row.status, scans: Number(row.scans),
  createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString(),
});
const newCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

export async function listLinks(userId: number): Promise<ChangeableLink[]> {
  const rows = await db.execute<LinkRow>(sql`SELECT * FROM short_links WHERE user_id=${userId} AND status<>'deleted' ORDER BY created_at DESC, code`);
  return rows.map(serialize);
}

export async function createLink(userId: number, destination: string, label: string): Promise<ChangeableLink> {
  // Counts deleted links too, so creating and deleting in a loop can't be used to mint many links.
  if (!(await reserve('link_create', String(userId), 20, DAY)).allowed) throw new LinkError('too_many_links', 'You’ve made a lot of links today. Try again tomorrow.', 429);
  return db.transaction(async tx => {
    // Locking the account makes the limit hold when two requests arrive together.
    await tx.execute(sql`SELECT 1 FROM users WHERE user_id=${userId} FOR UPDATE`);
    const [{ total }] = await tx.execute<{ [key: string]: unknown; total: number }>(sql`SELECT count(*)::int AS total FROM short_links WHERE user_id=${userId} AND status<>'deleted'`);
    if (Number(total) >= MAX_LINKS_PER_ACCOUNT) throw new LinkError('link_limit', `You can have ${MAX_LINKS_PER_ACCOUNT} links. Delete one you haven’t printed, or point an existing one somewhere new.`, 409);
    for (let attempt = 0; attempt < 5; attempt++) {
      const [row] = await tx.execute<LinkRow>(sql`INSERT INTO short_links (code,user_id,label,destination) VALUES (${newCode()},${userId},${label},${destination}) ON CONFLICT (code) DO NOTHING RETURNING *`);
      if (row) return serialize(row);
    }
    throw new Error('Could not allocate a link code.');
  });
}

export async function updateLink(userId: number, code: string, change: { destination?: string; label?: string; paused?: boolean }): Promise<ChangeableLink> {
  if (!(await reserve('link_update', String(userId), 60, HOUR)).allowed) throw new LinkError('too_many_changes', 'Too many changes at once. Try again in an hour.', 429);
  const status = change.paused === undefined ? null : change.paused ? 'paused' : 'active';
  const [row] = await db.execute<LinkRow>(sql`
    UPDATE short_links SET destination=COALESCE(${change.destination ?? null},destination), label=COALESCE(${change.label ?? null},label),
      status=COALESCE(${status},status), updated_at=now()
    WHERE code=${code} AND user_id=${userId} AND status IN ('active','paused') RETURNING *`);
  if (row) return serialize(row);
  const [blocked] = await db.execute(sql`SELECT 1 FROM short_links WHERE code=${code} AND user_id=${userId} AND status='blocked'`);
  if (blocked) throw new LinkError('link_blocked', 'This link was turned off after a review. Contact support if you think that’s a mistake.', 403);
  throw new LinkError('link_not_found', 'We couldn’t find that link.', 404);
}

/** Stops the link for good. The empty row stays so the code is never given to anyone else. */
export async function deleteLink(userId: number, code: string): Promise<void> {
  const rows = await db.execute(sql`UPDATE short_links SET status='deleted', destination=NULL, label='', updated_at=now() WHERE code=${code} AND user_id=${userId} AND status<>'deleted' RETURNING 1`);
  if (!rows.length) throw new LinkError('link_not_found', 'We couldn’t find that link.', 404);
}

/** What a scan should do. Links whose owner is gone never open. */
export async function resolveLink(code: string): Promise<{ destination: string } | { unavailable: 'paused' | 'gone' }> {
  const [row] = await db.execute<{ [key: string]: unknown; destination: string | null; status: string; owned: boolean }>(sql`SELECT destination,status,user_id IS NOT NULL AS owned FROM short_links WHERE code=${code}`);
  if (row?.owned && row.status === 'active' && row.destination) return { destination: row.destination };
  return { unavailable: row?.owned && row.status === 'paused' ? 'paused' : 'gone' };
}

/** A plain total. Nothing about the visitor is stored. */
export async function countScan(code: string): Promise<void> {
  await db.execute(sql`UPDATE short_links SET scans=scans+1 WHERE code=${code}`);
}
export const isCountableScan = (request: Request) => request.method === 'GET' && !/bot|crawler|spider|preview|facebookexternalhit|whatsapp/i.test(request.headers.get('user-agent') || '');

export async function reportLink(request: Request, code: string, reason: ReportReason, details: string): Promise<void> {
  // Daily keyed hash, so the limit works without storing anyone's address.
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const key = createHmac('sha256', process.env.JWT_SECRET || 'local-link-reports').update(`link-report:${new Date().toISOString().slice(0, 10)}:${ip}`).digest('hex');
  if (!(await reserve('link_report', key, 5, HOUR)).allowed) throw new LinkError('too_many_reports', 'You’ve sent several reports. Try again in an hour.', 429);
  const rows = await db.execute(sql`INSERT INTO short_link_reports (code,reason,details) SELECT code,${reason},${details} FROM short_links WHERE code=${code} AND status<>'deleted' RETURNING 1`);
  if (!rows.length) throw new LinkError('link_not_found', 'We couldn’t find that link. Check the code and try again.', 404);
}

/** Admin view: reported links first, or one link by code. */
export async function listLinksForReview(code: string | null): Promise<AdminLink[]> {
  const rows = await db.execute<LinkRow & { email: string | null; reports: AdminLink['reports'] | null }>(sql`
    SELECT l.*, u.email, r.reports FROM short_links l LEFT JOIN users u ON u.user_id=l.user_id
    LEFT JOIN LATERAL (SELECT json_agg(json_build_object('reason',reason,'details',details,'createdAt',created_at) ORDER BY created_at DESC) AS reports
      FROM short_link_reports WHERE code=l.code AND resolved_at IS NULL) r ON true
    WHERE l.status<>'deleted' AND ${code ? sql`l.code=${code}` : sql`(r.reports IS NOT NULL OR l.status='blocked')`}
    ORDER BY (r.reports IS NOT NULL) DESC, l.updated_at DESC LIMIT 100`);
  return rows.map(row => ({ ...serialize(row), ownerEmail: row.email, reports: row.reports ?? [], openReports: row.reports?.length ?? 0 }));
}

/** Block, unblock, or dismiss reports. Each one settles the link's open reports. */
export async function moderateLink(code: string, action: 'block' | 'unblock' | 'dismiss'): Promise<void> {
  await db.transaction(async tx => {
    // An unblocked link comes back paused: its owner decides when it goes live again.
    const rows = action === 'block' ? await tx.execute(sql`UPDATE short_links SET status='blocked', updated_at=now() WHERE code=${code} AND status IN ('active','paused','blocked') RETURNING 1`)
      : action === 'unblock' ? await tx.execute(sql`UPDATE short_links SET status='paused', updated_at=now() WHERE code=${code} AND status='blocked' RETURNING 1`)
      : await tx.execute(sql`SELECT 1 FROM short_links WHERE code=${code} AND status<>'deleted'`);
    if (!rows.length) throw new LinkError('link_not_found', 'We couldn’t find that link.', 404);
    await tx.execute(sql`UPDATE short_link_reports SET resolved_at=now() WHERE code=${code} AND resolved_at IS NULL`);
  });
}
