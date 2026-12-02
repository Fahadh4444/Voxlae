import { z } from 'zod';
import { STORE_THEMES } from './themes';
import { isStoreImageDataUrl, jsonBytes, MAX_IMAGE_DATA_URL_LENGTH, MAX_STORE_DOCUMENT_BYTES } from './images';
export const slugSchema = z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/, 'Use 3–30 lowercase letters, numbers, or hyphens; start and end with a letter or number.');
const webUrl = z.string().trim().max(2000).refine(value => { try { const url = new URL(value); return ['http:','https:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; } }, 'Use a full http:// or https:// URL.');
const optionalUrl = z.string().trim().max(2000).refine(value=>!value||webUrl.safeParse(value).success,'Use a full http:// or https:// URL.');
const imageUrl = z.string().max(MAX_IMAGE_DATA_URL_LENGTH).transform(value=>value.startsWith('data:')?value:value.trim()).refine(value=>!value||webUrl.safeParse(value).success||isStoreImageDataUrl(value),'Choose a compressed JPEG or WebP image, or use a full http:// or https:// image URL.');
const item = z.object({
  id:z.uuid(), type:z.enum(['link','product','heading']), title:z.string().trim().min(1,'Add a title.').max(120),
  description:z.string().trim().max(400), url:optionalUrl, imageUrl,
  priceLabel:z.string().trim().max(40), visible:z.boolean(),
}).refine(value=>value.type==='heading'||Boolean(value.url), { message:'Links and product recommendations need a destination URL.',path:['url'] });
export const documentSchema = z.object({
  displayName:z.string().trim().min(1,'Add a display name.').max(100), bio:z.string().trim().max(500), avatarUrl:imageUrl,coverUrl:imageUrl,
  socials:z.array(z.object({platform:z.enum(['Instagram','YouTube','Facebook','LinkedIn','X','Website']),url:webUrl})).max(6).refine(socials=>new Set(socials.map(s=>s.platform)).size===socials.length,'Each social platform can only be added once.'),
  items:z.array(item).max(100).refine(items=>new Set(items.map(i=>i.id)).size===items.length,'Content IDs must be unique.'),
  appearance:z.object({
    theme:z.string().refine(id=>STORE_THEMES.some(theme=>theme.id===id),'Choose an available theme.'),
    layout:z.enum(['stack','grid','editorial']), font:z.enum(['modern','classic','rounded','mono','humanist','display']),
    corners:z.enum(['square','soft','round','pill']), buttons:z.enum(['solid','outline','soft']), background:z.enum(['solid','gradient','dots']),
    accent:z.union([z.literal(''),z.string().regex(/^#[0-9a-fA-F]{6}$/,'Use a six-digit hex colour.')]),
  }),
  settings:z.object({title:z.string().trim().max(70),description:z.string().trim().max(180),indexable:z.boolean(),showBranding:z.boolean()}),
}).refine(value=>jsonBytes(value)<=MAX_STORE_DOCUMENT_BYTES,'Your store is too large. Remove an image or use an image URL.');
// Local recovery intentionally accepts incomplete text and URLs without trimming it.
// It checks structure and bounds only; server saves/publishing still use documentSchema.
const draftText = z.string().max(2000);
export const recoverableDocumentSchema = z.object({
  displayName:draftText,bio:draftText,avatarUrl:z.string().max(MAX_IMAGE_DATA_URL_LENGTH),coverUrl:z.string().max(MAX_IMAGE_DATA_URL_LENGTH),
  socials:z.array(z.object({platform:z.string().max(40),url:draftText})).max(6),
  items:z.array(z.object({id:z.uuid(),type:z.enum(['link','product','heading']),title:draftText,description:draftText,url:draftText,imageUrl:z.string().max(MAX_IMAGE_DATA_URL_LENGTH),priceLabel:draftText,visible:z.boolean()})).max(100),
  appearance:documentSchema.shape.appearance.extend({accent:draftText}),
  settings:documentSchema.shape.settings.extend({title:draftText,description:draftText}),
}).refine(value=>jsonBytes(value)<=MAX_STORE_DOCUMENT_BYTES,'Your store is too large. Remove an image or use an image URL.');
export const createStoreSchema=z.object({slug:slugSchema,displayName:z.string().trim().min(1).max(100)});
export const saveStoreSchema=z.object({version:z.number().int().positive(),document:documentSchema});
export const publishStoreSchema=z.object({version:z.number().int().positive(),publish:z.boolean()});
export const visitSchema=z.object({visitId:z.uuid(),referrer:z.string().max(2000).optional(),device:z.enum(['mobile','tablet','desktop'])});
