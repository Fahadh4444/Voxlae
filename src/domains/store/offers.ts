import type { StoreItem } from './types';

/** Short label above an offer title, e.g. "1:1 session · 30 min" or "Digital product · PDF guide". */
export function offerKindLabel(item: Pick<StoreItem, 'type' | 'offer'>): string {
  if (item.type === 'session') return item.offer?.durationMinutes ? `1:1 session · ${item.offer.durationMinutes} min` : '1:1 session';
  const format = item.offer?.format.trim();
  return format ? `Digital product · ${format}` : 'Digital product';
}

/** Hostname of the creator's checkout/booking link, shown so buyers know where they will pay. */
export function checkoutHost(url: string): string {
  try {
    const { hostname, protocol } = new URL(url);
    if (!['http:', 'https:'].includes(protocol)) return '';
    return hostname.replace(/^www\./, '');
  } catch { return ''; }
}

/** "What's included" is edited as one item per line. */
export function includesList(value: string): string[] {
  return value.split('\n').map(line => line.replace(/^[\s•*-]+/, '').trim()).filter(Boolean).slice(0, 20);
}
