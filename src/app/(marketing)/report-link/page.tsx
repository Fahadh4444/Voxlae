import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ReportLinkForm from '@/components/links/ReportLinkForm';

export const metadata: Metadata = { title: 'Report a link', description: 'Tell Voxlae about a voxlae.com/r/ link that opens something unsafe.', alternates: { canonical: '/report-link' }, robots: { index: false, follow: true } };

export default function Page() { return <MainLayout className="vx-public-resource-layout"><ReportLinkForm /></MainLayout>; }
