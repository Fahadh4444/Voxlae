/** Paths to Voxlae-hosted Store photos: /media/<uuid>.webp or .jpg. Safe to import in the browser. */
export const MEDIA_FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(webp|jpg)$/;
export const isStoreMediaPath = (value: string) => value.startsWith('/media/') && MEDIA_FILE.test(value.slice(7));
/** Largest photo upload accepted, in bytes. */
export const MAX_MEDIA_BYTES = 1_048_576;
