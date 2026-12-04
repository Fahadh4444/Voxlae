import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { uploadedImageType } from './images';
import { StoreError } from './service';
import { MEDIA_FILE } from './media-path';
export { isStoreMediaPath, MAX_MEDIA_BYTES } from './media-path';

/**
 * Store photos (profile, cover, item images) live in Cloudflare R2, not in the Store document.
 * The document keeps only a `/media/<id>.<ext>` path; `store_media` records which Store owns each file.
 *
 * Files are removed when neither the draft nor the published Store uses them any more: after every
 * save, publish, upload and editor load, and when the account is deleted. A fresh upload that is not
 * saved yet is kept for UNSAVED_MEDIA_GRACE_MINUTES so the editor can still save it.
 */
export const MEDIA_PER_STORE = 300;
export const UNSAVED_MEDIA_GRACE_MINUTES = 60;
export type MediaKind = 'avatar' | 'cover' | 'item';

const CONTENT_TYPES = { webp: 'image/webp', jpg: 'image/jpeg' } as const;
const objectKey = (file: string) => `store-media/${file}`;

type StoredObject = { body: ReadableStream | Uint8Array; size: number };
type MediaBucket = {
  put(key: string, value: Uint8Array, options: { httpMetadata: { contentType: string; cacheControl: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; size: number } | null>;
  delete(keys: string | string[]): Promise<void>;
};

/** The R2 binding on Cloudflare Workers. */
function r2(): MediaBucket | undefined {
  const context = (globalThis as Record<symbol, unknown>)[Symbol.for('__cloudflare-context__')] as { env?: { STORE_MEDIA?: MediaBucket } } | undefined;
  return context?.env?.STORE_MEDIA;
}
/** Outside Workers (next dev, local tests) files go to a git-ignored folder with the same keys. */
async function localFile(key: string) {
  const path = await import('node:path');
  return path.join(process.env.LOCAL_MEDIA_DIR || path.join(process.cwd(), '.local-media'), key);
}
const storage = {
  async put(key: string, data: Uint8Array, contentType: string) {
    const bucket = r2();
    if (bucket) { await bucket.put(key, data, { httpMetadata: { contentType, cacheControl: 'public, max-age=31536000, immutable' } }); return; }
    const fs = await import('node:fs/promises'); const path = await import('node:path');
    const file = await localFile(key); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, data);
  },
  async get(key: string): Promise<StoredObject | null> {
    const bucket = r2();
    if (bucket) { const object = await bucket.get(key); return object ? { body: object.body, size: object.size } : null; }
    const fs = await import('node:fs/promises');
    try { const data = new Uint8Array(await fs.readFile(await localFile(key))); return { body: data, size: data.byteLength }; } catch { return null; }
  },
  async delete(keys: string[]) {
    if (!keys.length) return;
    const bucket = r2();
    if (bucket) { for (let at = 0; at < keys.length; at += 1000) await bucket.delete(keys.slice(at, at + 1000)); return; }
    const fs = await import('node:fs/promises');
    await Promise.all(keys.map(async key => fs.rm(await localFile(key), { force: true })));
  },
};

/** Validates and stores an uploaded photo for the creator's Store, returning the path to put in the document. */
export async function saveStoreMedia(userId: number, kind: MediaKind, data: Uint8Array) {
  const type = uploadedImageType(data);
  if (!type) throw new StoreError('invalid_image', 'Upload a JPEG or WebP photo up to 2048 × 2048 pixels.', 400);
  const ext = type === 'webp' ? 'webp' : 'jpg';
  const [store] = await db.execute<{ [key: string]: unknown; id: string; files: number }>(sql`SELECT s.id,(SELECT count(*)::int FROM store_media m WHERE m.store_id=s.id) AS files FROM creator_stores s WHERE s.user_id=${userId}`);
  if (!store) throw new StoreError('store_not_found', 'Create your store first.', 404);
  if (store.files >= MEDIA_PER_STORE) {
    await cleanupStoreMedia(store.id);
    const [{ files }] = await db.execute<{ [key: string]: unknown; files: number }>(sql`SELECT count(*)::int AS files FROM store_media WHERE store_id=${store.id}`);
    if (files >= MEDIA_PER_STORE) throw new StoreError('too_many_images', 'Your Store has too many photos. Remove some, save, and try again.', 409);
  }
  const [row] = await db.execute<{ [key: string]: unknown; id: string }>(sql`INSERT INTO store_media (store_id,kind,content_type,bytes) VALUES (${store.id},${kind},${CONTENT_TYPES[ext]},${data.byteLength}) RETURNING id`);
  const file = `${row.id}.${ext}`;
  try { await storage.put(objectKey(file), data, CONTENT_TYPES[ext]); }
  catch (error) { await db.execute(sql`DELETE FROM store_media WHERE id=${row.id}`); throw error; }
  return { storeId: store.id, url: `/media/${file}` };
}

/** A stored photo for the public `/media/<file>` route, or null. */
export async function readStoreMedia(file: string) {
  const match = MEDIA_FILE.exec(file);
  if (!match) return null;
  const object = await storage.get(objectKey(file));
  return object ? { ...object, contentType: CONTENT_TYPES[match[2] as 'webp' | 'jpg'] } : null;
}

/**
 * Deletes this Store's photos that neither the draft nor the published Store uses.
 * Recent unsaved uploads are kept unless includeRecent is set (never by default).
 */
export async function cleanupStoreMedia(storeId: string, { includeRecent = false } = {}) {
  const unused = await db.execute<{ [key: string]: unknown; id: string; content_type: string }>(sql`
    SELECT m.id,m.content_type FROM store_media m JOIN creator_stores s ON s.id=m.store_id
    WHERE m.store_id=${storeId}
      AND (${includeRecent}::boolean OR m.created_at < now()-make_interval(mins=>${UNSAVED_MEDIA_GRACE_MINUTES}::int))
      AND position(m.id::text IN s.draft::text)=0
      AND position(m.id::text IN coalesce(s.published_document::text,''))=0`);
  if (!unused.length) return 0;
  // Files first: a failed file delete leaves the row, so the next cleanup retries it.
  await storage.delete(unused.map(row => objectKey(`${row.id}.${row.content_type === 'image/webp' ? 'webp' : 'jpg'}`)));
  await db.execute(sql`DELETE FROM store_media WHERE id IN (${sql.join(unused.map(row => sql`${row.id}::uuid`), sql`,`)})`);
  return unused.length;
}

/** Runs cleanup without letting a storage problem fail the creator's request. */
export async function cleanupStoreMediaQuietly(storeId: string | undefined) {
  if (!storeId) return;
  try { await cleanupStoreMedia(storeId); } catch (error) { console.error('[store-media] cleanup failed', error instanceof Error ? error.name : 'UnknownError'); }
}

/** Storage keys of every photo the user's Store owns, read before the account is deleted. */
export async function mediaKeysForUser(userId: number) {
  const rows = await db.execute<{ [key: string]: unknown; id: string; content_type: string }>(sql`SELECT m.id,m.content_type FROM store_media m JOIN creator_stores s ON s.id=m.store_id WHERE s.user_id=${userId}`);
  return rows.map(row => objectKey(`${row.id}.${row.content_type === 'image/webp' ? 'webp' : 'jpg'}`));
}
/** Removes files whose database rows are already gone (account deletion). */
export async function deleteMediaFiles(keys: string[]) {
  try { await storage.delete(keys); } catch (error) { console.error('[store-media] file delete failed', error instanceof Error ? error.name : 'UnknownError'); }
}
