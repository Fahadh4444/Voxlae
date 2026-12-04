import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { isOfferType, newStoreDocument, type CreatorStore, type PublicStore, type StoreDocument, type StoreAnalytics, type StoreItem } from './types';
import { slugSchema, documentSchema } from './validation';
import { recordActivation } from '@/domains/activation/service';
import { storeIndexingIssues } from './seo';

export class StoreError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}
const RESERVED = new Set(['voxlae','admin','support','help','api','store','stores','settings','account','signin','signup','privacy','terms','www','official','payments','dashboard','login','templates','creators']);
/** A Store address can change once in this many days. */
export const ADDRESS_CHANGE_COOLDOWN_DAYS = 14;
/** An old address keeps redirecting to the new one, and stays reserved for its owner, this long. */
export const OLD_ADDRESS_REDIRECT_DAYS = 30;
const DAY_MS = 86_400_000;
type StoreRow = { [key:string]:unknown; id:string; slug:string; draft:StoreDocument; published:boolean; version:number; published_at:string|null; updated_at:string; slug_changed_at:string|null };
function nextAddressChange(changedAt: string|null) {
  if (!changedAt) return null;
  const next = new Date(changedAt).getTime() + ADDRESS_CHANGE_COOLDOWN_DAYS * DAY_MS;
  return next > Date.now() ? new Date(next).toISOString() : null;
}
function serialize(row: StoreRow): CreatorStore {
  return { id:row.id, slug:row.slug, draft:row.draft, published:row.published, version:Number(row.version), publishedAt:row.published_at ? new Date(row.published_at).toISOString() : null, updatedAt:new Date(row.updated_at).toISOString(), nextAddressChangeAt:nextAddressChange(row.slug_changed_at) };
}
function isUniqueViolation(error: unknown) {
  const cause=error as {code?:string;cause?:{code?:string}};
  return (cause.code || cause.cause?.code)==='23505';
}
export async function getOwnStore(userId: number): Promise<CreatorStore|null> {
  const [row]=await db.execute<StoreRow>(sql`SELECT id,slug,draft,published,version,published_at,updated_at,slug_changed_at FROM creator_stores WHERE user_id=${userId}`);
  return row ? serialize(row) : null;
}
/** A name is taken by any Store's current address, or by another Store's recently replaced address. */
async function nameTaken(slug: string, userId: number) {
  const rows=await db.execute(sql`SELECT 1 FROM creator_stores WHERE slug=${slug}
    UNION ALL SELECT 1 FROM store_slug_redirects r JOIN creator_stores s ON s.id=r.store_id
      WHERE r.old_slug=${slug} AND s.user_id<>${userId} AND r.created_at>now()-make_interval(days=>${OLD_ADDRESS_REDIRECT_DAYS}::int)
    LIMIT 1`);
  return rows.length>0;
}
export async function availability(slug: string, userId: number) {
  if (RESERVED.has(slug)) return {slug,available:false,reason:'This name is reserved. Try another.'};
  const taken=await nameTaken(slug,userId);
  return {slug,available:!taken,reason:taken ? 'This name is already taken.' : 'This name is available.'};
}
export async function createStore(userId:number,slug:string,displayName:string) {
  if (RESERVED.has(slug)) throw new StoreError('name_unavailable','This store name is reserved.',409);
  const existing=await getOwnStore(userId);
  if (existing) return existing;
  if (await nameTaken(slug,userId)) throw new StoreError('name_unavailable','This name is already taken. Please choose another.',409);
  try {
    await db.execute(sql`INSERT INTO creator_stores (user_id,slug,draft) VALUES (${userId},${slug},${JSON.stringify(newStoreDocument(displayName))}::jsonb) ON CONFLICT (user_id) DO NOTHING`);
  } catch (error) {
    if (isUniqueViolation(error)) throw new StoreError('name_unavailable','Someone just claimed this name. Please choose another.',409);
    throw error;
  }
  const created = await getOwnStore(userId);
  if (created) await recordActivation(userId,'store_created');
  return created;
}
/**
 * Moves the Store to a new address. Allowed once every ADDRESS_CHANGE_COOLDOWN_DAYS. The old address
 * redirects to the new one for OLD_ADDRESS_REDIRECT_DAYS and only this Store can take it back meanwhile.
 */
export async function changeAddress(userId:number,slug:string) {
  if (RESERVED.has(slug)) throw new StoreError('name_unavailable','This name is reserved. Try another.',409);
  try {
    await db.transaction(async tx=>{
      const [store]=await tx.execute<{[key:string]:unknown;id:string;slug:string;slug_changed_at:string|null}>(sql`SELECT id,slug,slug_changed_at FROM creator_stores WHERE user_id=${userId} FOR UPDATE`);
      if (!store) throw new StoreError('store_not_found','Create your store first.',404);
      if (store.slug===slug) throw new StoreError('same_address','This is already your Store address.',400);
      const next=nextAddressChange(store.slug_changed_at);
      if (next) throw new StoreError('address_change_too_soon',`You can change your address again on ${new Date(next).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}.`,429);
      const taken=await tx.execute(sql`SELECT 1 FROM creator_stores WHERE slug=${slug}
        UNION ALL SELECT 1 FROM store_slug_redirects WHERE old_slug=${slug} AND store_id<>${store.id} AND created_at>now()-make_interval(days=>${OLD_ADDRESS_REDIRECT_DAYS}::int)
        LIMIT 1`);
      if (taken.length) throw new StoreError('name_unavailable','This name is already taken.',409);
      // Taking back one of this Store's old addresses (or an expired one) ends that redirect.
      await tx.execute(sql`DELETE FROM store_slug_redirects WHERE old_slug=${slug}`);
      await tx.execute(sql`INSERT INTO store_slug_redirects (old_slug,store_id) VALUES (${store.slug},${store.id}) ON CONFLICT (old_slug) DO UPDATE SET store_id=EXCLUDED.store_id,created_at=now()`);
      await tx.execute(sql`UPDATE creator_stores SET slug=${slug},slug_changed_at=now(),updated_at=now() WHERE id=${store.id}`);
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new StoreError('name_unavailable','Someone just claimed this name. Please choose another.',409);
    throw error;
  }
  return getOwnStore(userId);
}
/** The current address of a published Store that recently moved away from `oldSlug`, if any. */
export async function movedStoreAddress(oldSlug:string):Promise<string|null> {
  if (!slugSchema.safeParse(oldSlug).success) return null;
  const [row]=await db.execute<{[key:string]:unknown;slug:string}>(sql`SELECT s.slug FROM store_slug_redirects r JOIN creator_stores s ON s.id=r.store_id WHERE r.old_slug=${oldSlug} AND s.published=true AND r.created_at>now()-make_interval(days=>${OLD_ADDRESS_REDIRECT_DAYS}::int) LIMIT 1`);
  return row?.slug ?? null;
}
export async function saveStore(userId:number,version:number,document:StoreDocument) {
  const rows=await db.execute(sql`UPDATE creator_stores SET draft=${JSON.stringify(document)}::jsonb,version=version+1,updated_at=now() WHERE user_id=${userId} AND version=${version} RETURNING id`);
  if (!rows.length) throw new StoreError('edit_conflict','Your store changed in another tab. Reload before saving again.',409);
  return getOwnStore(userId);
}
export async function publishStore(userId:number,version:number,publish:boolean) {
  if (publish) {
    const current = await getOwnStore(userId);
    if (!current || current.version !== version) throw new StoreError('edit_conflict','Your store changed in another tab. Reload before publishing.',409);
    if (!documentSchema.safeParse(current.draft).success) throw new StoreError('validation_error','Check your saved Store content before publishing.',400);
  }
  const rows=await db.execute(sql`UPDATE creator_stores SET published=${publish},published_document=CASE WHEN ${publish} THEN draft ELSE published_document END,published_at=CASE WHEN ${publish} THEN now() ELSE published_at END,version=version+1,updated_at=now() WHERE user_id=${userId} AND version=${version} RETURNING id`);
  if (!rows.length) throw new StoreError('edit_conflict','Your store changed in another tab. Reload before publishing.',409);
  if (publish) await recordActivation(userId,'store_published');
  return getOwnStore(userId);
}
export async function getPublicStore(slug:string):Promise<PublicStore|null> {
  if (!slugSchema.safeParse(slug).success) return null;
  const [row]=await db.execute<{[key:string]:unknown;id:string;slug:string;document:StoreDocument;email_verified:boolean;published_at:string}>(sql`SELECT s.id,s.slug,s.published_document AS document,s.published_at,u.email_verified FROM creator_stores s JOIN users u ON u.user_id=s.user_id WHERE s.slug=${slug} AND s.published=true LIMIT 1`);
  return row ? {id:row.id,slug:row.slug,document:row.document,indexable:row.document.settings.indexable && storeIndexingIssues(row.document,row.email_verified).length===0,publishedAt:new Date(row.published_at).toISOString()} : null;
}
/** A visible, published digital product or session. Drafts and hidden items are never returned. */
export async function getPublicOffer(slug:string,itemId:string):Promise<{store:PublicStore;item:StoreItem}|null> {
  const store=await getPublicStore(slug);
  const item=store?.document.items.find(item=>item.id===itemId&&item.visible&&isOfferType(item.type)&&item.offer);
  return store&&item ? {store,item} : null;
}
export async function recordVisit(storeId:string,visitId:string,referrer:string,device:string) {
  let source='Direct';
  try { if (referrer) {const url=new URL(referrer);if(['http:','https:'].includes(url.protocol))source=url.hostname.slice(0,255);} } catch { /* Missing/refused referrer is direct traffic. */ }
  await db.execute(sql`INSERT INTO store_visits (store_id,visit_id,referrer,device) VALUES (${storeId},${visitId},${source},${device}) ON CONFLICT (store_id,visit_id) DO NOTHING`);
}
export async function recordClick(storeId:string,visitId:string,itemId:string,title:string) {
  await db.execute(sql`INSERT INTO store_clicks (store_id,visit_id,item_id,item_title) SELECT store_id,visit_id,${itemId}::uuid,${title} FROM store_visits WHERE store_id=${storeId} AND visit_id=${visitId}::uuid ON CONFLICT (store_id,visit_id,item_id) DO NOTHING`);
}
export async function analytics(userId:number,days:number):Promise<StoreAnalytics> {
  const store=await getOwnStore(userId);
  if (!store) throw new StoreError('store_not_found','Create your store first.',404);
  const start=new Date();start.setUTCHours(0,0,0,0);start.setUTCDate(start.getUTCDate()-days+1);const since=start.toISOString();
  const [visits,clicks,daily,links,referrers,devices]=await Promise.all([
    db.execute<{[key:string]:unknown;count:string}>(sql`SELECT count(*) AS count FROM store_visits WHERE store_id=${store.id} AND visited_at>=${since}::timestamptz`),
    db.execute<{[key:string]:unknown;count:string;clicked_visits:string}>(sql`SELECT count(*) AS count,count(DISTINCT visit_id) FILTER (WHERE EXISTS (SELECT 1 FROM store_visits v WHERE v.store_id=c.store_id AND v.visit_id=c.visit_id AND v.visited_at>=${since}::timestamptz)) AS clicked_visits FROM store_clicks c WHERE store_id=${store.id} AND clicked_at>=${since}::timestamptz`),
    db.execute<{[key:string]:unknown;date:string;visits:string;clicks:string}>(sql`SELECT d.day::date::text AS date,(SELECT count(*) FROM store_visits v WHERE v.store_id=${store.id} AND v.visited_at>=(d.day AT TIME ZONE 'UTC') AND v.visited_at<((d.day+interval '1 day') AT TIME ZONE 'UTC')) AS visits,(SELECT count(*) FROM store_clicks c WHERE c.store_id=${store.id} AND c.clicked_at>=(d.day AT TIME ZONE 'UTC') AND c.clicked_at<((d.day+interval '1 day') AT TIME ZONE 'UTC')) AS clicks FROM generate_series((now() AT TIME ZONE 'UTC')::date-(${days}-1)*interval '1 day',(now() AT TIME ZONE 'UTC')::date,interval '1 day') d(day) ORDER BY d.day`),
    db.execute<{[key:string]:unknown;title:string;clicks:string}>(sql`SELECT max(item_title) AS title,count(*) AS clicks FROM store_clicks WHERE store_id=${store.id} AND clicked_at>=${since}::timestamptz GROUP BY item_id ORDER BY count(*) DESC LIMIT 10`),
    db.execute<{[key:string]:unknown;source:string;visits:string}>(sql`SELECT referrer AS source,count(*) AS visits FROM store_visits WHERE store_id=${store.id} AND visited_at>=${since}::timestamptz GROUP BY referrer ORDER BY count(*) DESC LIMIT 10`),
    db.execute<{[key:string]:unknown;device:string;visits:string}>(sql`SELECT device,count(*) AS visits FROM store_visits WHERE store_id=${store.id} AND visited_at>=${since}::timestamptz GROUP BY device ORDER BY count(*) DESC`),
  ]);
  return {days,visits:Number(visits[0].count),clicks:Number(clicks[0].count),clickedVisits:Number(clicks[0].clicked_visits),daily:daily.map(r=>({date:r.date,visits:Number(r.visits),clicks:Number(r.clicks)})),links:links.map(r=>({title:r.title,clicks:Number(r.clicks)})),referrers:referrers.map(r=>({source:r.source,visits:Number(r.visits)})),devices:devices.map(r=>({device:r.device,visits:Number(r.visits)}))};
}

export async function listPublicStoreSlugs() {
  const rows=await db.execute<{[key:string]:unknown;slug:string;published_at:string;document:StoreDocument;email_verified:boolean}>(sql`SELECT s.slug,s.published_at,s.published_document AS document,u.email_verified FROM creator_stores s JOIN users u ON u.user_id=s.user_id WHERE s.published=true AND s.published_document #>> '{settings,indexable}'='true' ORDER BY s.id LIMIT 10000`);
  return rows.filter(row=>storeIndexingIssues(row.document,row.email_verified).length===0).map(row=>({slug:row.slug,updatedAt:new Date(row.published_at).toISOString()}));
}
