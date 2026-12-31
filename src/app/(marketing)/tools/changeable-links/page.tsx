import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import LinksToolPage from '@/components/links/LinksToolPage';

export const metadata: Metadata = { title: { absolute: 'Free Changeable Links for QR Codes | Voxlae' }, description: 'Make a free short link and change where it goes at any time, even after you’ve printed its QR code on clothing, packaging, posters or cards.', alternates: { canonical: '/tools/changeable-links' }, openGraph: { title: 'Changeable links', description: 'A short link you can change after you print it.', url: '/tools/changeable-links', images: [{ url: '/og/marketing/changeable-links', width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image', title: 'Changeable links', images: ['/og/marketing/changeable-links'] } };

export default function Page() { return <MainLayout className="vx-public-resource-layout"><LinksToolPage /></MainLayout>; }
