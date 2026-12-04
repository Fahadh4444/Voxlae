import { z } from 'zod';
import type { CreatorStore, StoreDocument, StoreItem } from './types';
import { recoverableDocumentSchema } from './validation';
import { MAX_STORE_REQUEST_BYTES } from './images';

export const draftKey = (id: string) => `voxlae:store-draft:${id}`;
const savedDraftSchema = z.object({version:z.number().int().positive(),document:recoverableDocumentSchema});
export function recoverDraft(store: CreatorStore, raw: string | null): {document:StoreDocument;version:number;conflict:boolean;recovered:boolean} {
  if (raw && raw.length <= MAX_STORE_REQUEST_BYTES) {
    try {
      const result = savedDraftSchema.safeParse(JSON.parse(raw));
      if (result.success) return {...result.data,conflict:result.data.version !== store.version,recovered:true};
    } catch { /* Malformed local storage never replaces the server draft. */ }
  }
  return {document:store.draft,version:store.version,conflict:false,recovered:false};
}

export function restoreRemovedItem(items: StoreItem[], removed: {item:StoreItem;index:number}) {
  if (items.length >= 100 || items.some(item=>item.id === removed.item.id)) return items;
  const result = [...items]; result.splice(Math.min(removed.index, result.length),0,removed.item); return result;
}

export function validationField(path: PropertyKey[], document: StoreDocument): string {
  if (path[0] === 'items' && typeof path[1] === 'number') return `item-${document.items[path[1]]?.id}-${path.length > 2 ? path.slice(2).map(String).join('.') : 'title'}`;
  if (path[0] === 'socials' && typeof path[1] === 'number') return `social-${document.socials[path[1]]?.platform}`;
  return path.join('.');
}
