export type StoreLayout = 'stack' | 'grid' | 'editorial';
/** How the Store is arranged on wide screens. Phones always show one column. Missing means 'centered'. */
export type StoreDesktopLayout = 'centered' | 'sidebar' | 'wide';
export const STORE_DESKTOP_LAYOUTS: StoreDesktopLayout[] = ['centered', 'sidebar', 'wide'];
export type StoreFont = 'modern' | 'classic' | 'rounded' | 'mono' | 'humanist' | 'display';
/**
 * Store content types. `product` is the original outbound recommendation (shown as
 * "Recommendation" in the editor); `digital` and `session` are the creator's own offers.
 */
export type StoreItemType = 'link' | 'product' | 'heading' | 'digital' | 'session';
export type StoreOfferType = Extract<StoreItemType, 'digital' | 'session'>;
export const STORE_CURRENCIES = ['INR', 'USD'] as const;
export type StoreCurrency = (typeof STORE_CURRENCIES)[number];
export const SESSION_DURATIONS = [15, 20, 30, 45, 60, 90, 120] as const;
export const SESSION_MEETINGS = ['Google Meet', 'Zoom', 'Phone call', 'Other'] as const;
export type SessionMeeting = (typeof SESSION_MEETINGS)[number];
/**
 * Details for a digital product or 1:1 session. The price is stored in minor units
 * (paise/cents) so later native checkout can charge it exactly; null means "not set yet".
 * Until native checkout exists, buyers pay through the creator's own checkout link (`item.url`).
 */
export type StoreOffer = {
  price: number | null;
  currency: StoreCurrency;
  details: string;
  includes: string;
  format: string;
  durationMinutes: number | null;
  meeting: SessionMeeting;
  policy: string;
  buttonLabel: string;
};
export type StoreItem = {
  id: string;
  type: StoreItemType;
  title: string;
  description: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  visible: boolean;
  offer?: StoreOffer;
};
export const isOfferType = (type: StoreItemType): type is StoreOfferType => type === 'digital' || type === 'session';
export function newOffer(type: StoreOfferType): StoreOffer {
  return { price: null, currency: 'INR', details: '', includes: '', format: '', durationMinutes: type === 'session' ? 30 : null, meeting: 'Google Meet', policy: '', buttonLabel: '' };
}
/** Format a minor-unit amount for display. Whole amounts show without decimals. */
export function formatPrice(amount: number | null | undefined, currency: StoreCurrency): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '';
  if (amount === 0) return 'Free';
  const whole = amount % 100 === 0;
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(amount / 100);
}
export function offerAction(item: Pick<StoreItem, 'type' | 'offer'>): string {
  const label = item.offer?.buttonLabel.trim();
  if (label) return label;
  if (item.offer?.price === 0) return item.type === 'session' ? 'Book for free' : 'Get it free';
  return item.type === 'session' ? 'Book a session' : 'Buy now';
}
export type StoreDocument = {
  displayName: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  socials: { platform: string; url: string }[];
  items: StoreItem[];
  appearance: {
    theme: string;
    layout: StoreLayout;
    desktop?: StoreDesktopLayout;
    font: StoreFont;
    corners: 'square' | 'soft' | 'round' | 'pill';
    buttons: 'solid' | 'outline' | 'soft';
    background: 'solid' | 'gradient' | 'dots';
    accent: string;
  };
  settings: { title: string; description: string; indexable: boolean; showBranding: boolean };
};
export type CreatorStore = {
  id: string;
  slug: string;
  draft: StoreDocument;
  published: boolean;
  version: number;
  publishedAt: string | null;
  updatedAt: string;
  /** When the address can next be changed, or null if it can be changed now. */
  nextAddressChangeAt: string | null;
};
export type PublicStore = { id: string; slug: string; document: StoreDocument; indexable: boolean; publishedAt: string };
export type StoreAnalytics = {
  days: number;
  visits: number;
  clicks: number;
  clickedVisits: number;
  daily: { date: string; visits: number; clicks: number }[];
  links: { title: string; clicks: number }[];
  referrers: { source: string; visits: number }[];
  devices: { device: string; visits: number }[];
};
export function newStoreDocument(displayName = ''): StoreDocument {
  return {
    displayName, bio: '', avatarUrl: '', coverUrl: '', socials: [], items: [],
    appearance: { theme: 'canvas', layout: 'stack', desktop: 'centered', font: 'modern', corners: 'soft', buttons: 'solid', background: 'solid', accent: '' },
    settings: { title: '', description: '', indexable: true, showBranding: true },
  };
}
