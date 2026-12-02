export type StoreLayout = 'stack' | 'grid' | 'editorial';
export type StoreFont = 'modern' | 'classic' | 'rounded' | 'mono' | 'humanist' | 'display';
export type StoreItem = {
  id: string;
  type: 'link' | 'product' | 'heading';
  title: string;
  description: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  visible: boolean;
};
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
    appearance: { theme: 'canvas', layout: 'stack', font: 'modern', corners: 'soft', buttons: 'solid', background: 'solid', accent: '' },
    settings: { title: '', description: '', indexable: true, showBranding: true },
  };
}
